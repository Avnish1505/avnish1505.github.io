"""Scores for the threshold explorer, from logits committed to cancer-fusion-ai.

For each of the 1,511 images in the ISIC 2018 Task 3 test set: the calibrated probability that the
lesion is malignant (melanoma, basal cell carcinoma or actinic keratosis), for v1 and for v2 fusion,
and the true class. No image, name or other data about a person is in the file. Temperatures and
thresholds are the ones in reports/v2/analysis.json, fitted on validation data only.

    python scripts/derive/export_isic_scores.py <cancer-fusion-ai checkout> public/data/isic2018-scores.json

Needs numpy only: the .pt files are read as the zip archives they are.
"""
import json
import sys
import zipfile
from pathlib import Path

import numpy as np

ROOT, OUT = Path(sys.argv[1]) / "reports", Path(sys.argv[2])
MALIGNANT = [0, 1, 4]  # akiec, bcc, mel in the repo's class order


def raw(path):
    with zipfile.ZipFile(path) as z:
        (name,) = [n for n in z.namelist() if "/data/" in n and n.rsplit("/", 1)[1].isdigit()]
        return z.read(name)


def load(stem):
    return np.frombuffer(raw(f"{stem}_logits.pt"), "<f4").reshape(-1, 7).astype(float), np.frombuffer(raw(f"{stem}_labels.pt"), "<i8")


def softmax(x):
    e = np.exp(x - x.max(1, keepdims=True))
    return e / e.sum(1, keepdims=True)


layer = json.loads((ROOT / "v2/analysis.json").read_text())["safety_layer"]
v2_key = next(k for k in layer if k not in ("v1",) and "fusion" in k)
runs = {"v1": ("v1", ROOT / "isic2018_test/cache/isic2018_test"), "v2": (v2_key, ROOT / "v2/fusion/eval/cache/external_isic2018_with_metadata")}
out, labels = {"classes": ["akiec", "bcc", "bkl", "df", "mel", "nv", "vasc"], "malignant": MALIGNANT, "scale": 100000, "models": {}}, None
for name, (key, stem) in runs.items():
    logits, y = load(stem)
    assert labels is None or (labels == y).all(), "v1 and v2 must be scored on the same images in the same order"
    labels = y
    p = softmax(logits / layer[key]["temperature"])[:, MALIGNANT].sum(1)
    ext = layer[key]["sets"]["external_isic2018"]
    thr = layer[key]["malignant_threshold"]
    bad = np.isin(y, MALIGNANT)
    flag = p >= thr
    assert abs(flag[bad].mean() - ext["malignant_sensitivity"]) < 1e-9
    assert abs((~flag[~bad]).mean() - ext["malignant_specificity"]) < 1e-9
    out["models"][name] = {"threshold": round(thr, 5), "scores": np.round(p * 100000).astype(int).tolist()}
    print(name, "missed", int((~flag & bad).sum()), "of", int(bad.sum()), "| flagged", int((flag & ~bad).sum()), "of", int((~bad).sum()))
out["labels"] = "".join(map(str, labels))
OUT.write_text(json.dumps(out, separators=(",", ":")))
print(OUT.stat().st_size, "bytes")
