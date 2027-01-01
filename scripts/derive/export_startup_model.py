"""Export the two production models of startup-success-predictor for the browser.

Writes, into public/data/:
  startup-clean.bin, startup-full.bin   the gradient-boosted trees, 12 bytes a node
  startup-model.json                    categories, calibration curve, and a parity sample

Nothing is retrained and no dataset row is copied. The parity sample is made of random inputs, with the
probability scikit-learn gives for each one and the contributions the shap library gives for some;
scripts/check-model.mjs replays them through the TypeScript port and fails if any answer differs.

    git clone https://github.com/Avnish1505/startup-success-predictor && cd startup-success-predictor
    pip install -r requirements.txt pycountry
    python <site>/scripts/derive/export_startup_model.py <site>/public/data
"""
import json
import struct
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import pycountry
import shap

OUT = Path(sys.argv[1])
P = Path("models/production")
REPO_SHA = "7b3a6e4"


def country_name(code):
    special = {"USA": "United States", "GBR": "United Kingdom", "KOR": "South Korea", "RUS": "Russia", "TWN": "Taiwan", "VNM": "Vietnam", "ROM": "Romania", "IRN": "Iran", "CZE": "Czechia", "BLM": "Saint Barthélemy"}
    if code in special:
        return special[code]
    c = pycountry.countries.get(alpha_3=code)
    return getattr(c, "common_name", c.name) if c else code


def export_trees(est, path):
    """Pre-order nodes: feature (255 for a leaf), offset to the right child, training rows that reached
    the node, then the threshold or the leaf value. The left child is always the next node."""
    out, sizes = bytearray(), []
    for (tree,) in est._predictors:
        nodes, start = tree.nodes, len(out)

        def walk(i):
            n = nodes[i]
            at = len(out)
            if n["is_leaf"]:
                out.extend(struct.pack("<BBHd", 255, 0, int(n["count"]), n["value"]))
                return
            assert not n["is_categorical"]
            out.extend(struct.pack("<BBHd", int(n["feature_idx"]), 0, int(n["count"]), n["num_threshold"]))
            walk(n["left"])
            off = (len(out) - at) // 12
            assert off < 256
            out[at + 1] = off
            walk(n["right"])

        walk(0)
        sizes.append((len(out) - start) // 12)
    path.write_bytes(out)
    return sizes


meta = {"repo": "startup-success-predictor", "sha": REPO_SHA, "models": {}}
enc_ref = None
for fs in ("clean", "full"):
    name = f"hist_gradient_boosting_{fs}_calibrated"
    md = json.loads((P / f"{name}_metadata.json").read_text())
    base, cal = joblib.load(P / f"{name}_base.joblib"), joblib.load(P / f"{name}.joblib")
    pre, clf = base.named_steps["preprocess"], base.named_steps["clf"]
    enc = pre.named_transformers_["cat"].named_steps["encoder"]
    cats = [list(map(str, c)) for c in enc.categories_]
    assert enc_ref in (None, cats)
    enc_ref = cats
    iso = cal.calibrated_classifiers_[0].calibrators[0]
    sizes = export_trees(clf, OUT / f"startup-{fs}.bin")
    meta["models"][fs] = {
        "numeric": md["numeric_features"], "trees": sizes, "baseline": float(clf._baseline_prediction[0, 0]),
        "iso": {"x": iso.X_thresholds_.tolist(), "y": iso.y_thresholds_.tolist()},
        "auc": md["roc_auc_after"], "nTest": md["n_test"],
    }

opts = json.loads((P / "category_options.json").read_text())
regions = json.loads((P / "region_by_country.json").read_text())
meta["encoder"] = dict(zip(("country_code", "region", "primary_category"), enc_ref))
meta["countries"] = sorted(([c, country_name(c)] for c in opts["country_code"]), key=lambda t: t[1])
meta["regions"] = regions
meta["categories"] = opts["primary_category"]

# Parity: random inputs, scikit-learn's own answers.
rng = np.random.default_rng(0)
N = 300
df = pd.DataFrame({
    "founded_year": rng.integers(1972, 2012, N).astype(float),
    "time_to_first_funding_days": rng.integers(-400, 9000, N).astype(float),
    "country_code": rng.choice(opts["country_code"] + ["UNKNOWN"], N),
    "region": rng.choice(opts["region"] + ["UNKNOWN"], N),
    "primary_category": rng.choice(opts["primary_category"] + ["UNKNOWN"], N),
    "funding_total_usd_log1p": np.log1p(rng.integers(0, 200_000_000, N).astype(float)),
    "funding_rounds": rng.integers(1, 12, N).astype(float),
    "funding_span_days": rng.integers(0, 4000, N).astype(float),
})
want, want_shap = {}, {}
for fs in ("clean", "full"):
    md = json.loads((P / f"hist_gradient_boosting_{fs}_calibrated_metadata.json").read_text())
    cal = joblib.load(P / f"hist_gradient_boosting_{fs}_calibrated.joblib")
    X = df[md["numeric_features"] + md["categorical_features"]]
    want[fs] = cal.predict_proba(X)[:, 1].tolist()
    base = joblib.load(P / f"hist_gradient_boosting_{fs}_calibrated_base.joblib")
    values = shap.TreeExplainer(base.named_steps["clf"]).shap_values(base.named_steps["preprocess"].transform(X[:60]))
    want_shap[fs] = np.asarray(values).tolist()
(OUT / "startup-model.json").write_text(json.dumps(meta, separators=(",", ":"), ensure_ascii=False))
Path(sys.argv[2]).write_text(json.dumps({"rows": df.to_dict("records"), "want": want, "shap": want_shap}, separators=(",", ":")))
print({k: (sum(v["trees"]), len(v["trees"]), len(v["iso"]["x"])) for k, v in meta["models"].items()})
