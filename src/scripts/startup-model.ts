// The two gradient-boosted models from startup-success-predictor, evaluated in the browser.
// scripts/derive/export_startup_model.py writes the files; scripts/check-model.mjs checks this port
// against scikit-learn's own answers.

export type FeatureSet = 'clean' | 'full';

export interface StartupInput {
  founded_year: number;
  time_to_first_funding_days: number;
  country_code: string;
  region: string;
  primary_category: string;
  /** US dollars. Used by the leaky model only. */
  funding_total_usd: number;
  funding_rounds: number;
  funding_span_days: number;
}

interface ModelMeta {
  numeric: string[];
  trees: number[];
  baseline: number;
  iso: { x: number[]; y: number[] };
  auc: number;
  nTest: number;
}

export interface StartupMeta {
  sha: string;
  models: Record<FeatureSet, ModelMeta>;
  encoder: { country_code: string[]; region: string[]; primary_category: string[] };
  countries: [code: string, name: string][];
  regions: Record<string, string[]>;
  categories: string[];
}

interface Trees {
  feature: Uint8Array;
  right: Uint8Array;
  /** Training rows that reached each node. */
  count: Uint16Array;
  value: Float64Array;
  roots: number[];
}

const LEAF = 255;
const NODE_BYTES = 12;

function parseTrees(buf: ArrayBuffer, sizes: number[]): Trees {
  const view = new DataView(buf);
  const n = buf.byteLength / NODE_BYTES;
  const t: Trees = { feature: new Uint8Array(n), right: new Uint8Array(n), count: new Uint16Array(n), value: new Float64Array(n), roots: [] };
  for (let i = 0; i < n; i++) {
    t.feature[i] = view.getUint8(i * NODE_BYTES);
    t.right[i] = view.getUint8(i * NODE_BYTES + 1);
    t.count[i] = view.getUint16(i * NODE_BYTES + 2, true);
    t.value[i] = view.getFloat64(i * NODE_BYTES + 4, true);
  }
  let at = 0;
  for (const size of sizes) {
    t.roots.push(at);
    at += size;
  }
  if (at !== n) throw new Error('model file does not match its metadata');
  return t;
}

/** Sum of the trees, in log-odds. */
function margin(t: Trees, baseline: number, x: number[]): number {
  let sum = baseline;
  for (const root of t.roots) {
    let i = root;
    while (t.feature[i] !== LEAF) i = x[t.feature[i]] <= t.value[i] ? i + 1 : i + t.right[i];
    sum += t.value[i];
  }
  return sum;
}

/**
 * Exact Shapley values, in log-odds: how far each input moved this answer from the average answer.
 * With so few inputs every combination can be tried. Where an input is left out, both branches are
 * followed and weighted by how many training rows took each one, as the shap library does.
 */
function shapley(t: Trees, x: number[]): number[] {
  const n = x.length, all = 1 << n;
  const expected = new Float64Array(all);
  const walk = (i: number, known: number): number => {
    const f = t.feature[i];
    if (f === LEAF) return t.value[i];
    const left = i + 1, right = i + t.right[i];
    if (known & (1 << f)) return walk(x[f] <= t.value[i] ? left : right, known);
    return (t.count[left] * walk(left, known) + t.count[right] * walk(right, known)) / (t.count[left] + t.count[right]);
  };
  for (let known = 0; known < all; known++) for (const root of t.roots) expected[known] += walk(root, known);

  const factorial = [1];
  for (let i = 1; i <= n; i++) factorial.push(factorial[i - 1] * i);
  const size = (m: number) => { let c = 0; for (; m; m &= m - 1) c++; return c; };
  return x.map((_, f) => {
    let sum = 0;
    for (let known = 0; known < all; known++) {
      if (known & (1 << f)) continue;
      const k = size(known);
      sum += (factorial[k] * factorial[n - k - 1] / factorial[n]) * (expected[known | (1 << f)] - expected[known]);
    }
    return sum;
  });
}

/** Isotonic calibration: straight lines between the fitted points, flat outside them. */
function interpolate(xs: number[], ys: number[], x: number): number {
  const last = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[last]) return ys[last];
  let lo = 0, hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= x) lo = mid; else hi = mid;
  }
  return ys[lo] + ((ys[hi] - ys[lo]) * (x - xs[lo])) / (xs[hi] - xs[lo]);
}

export class StartupModel {
  readonly meta: StartupMeta;
  private trees: Record<FeatureSet, Trees>;
  private codes: Record<'country_code' | 'region' | 'primary_category', Map<string, number>>;

  constructor(meta: StartupMeta, files: Record<FeatureSet, ArrayBuffer>) {
    this.meta = meta;
    this.trees = {
      clean: parseTrees(files.clean, meta.models.clean.trees),
      full: parseTrees(files.full, meta.models.full.trees),
    };
    const index = (list: string[]) => new Map(list.map((v, i) => [v, i]));
    this.codes = {
      country_code: index(meta.encoder.country_code),
      region: index(meta.encoder.region),
      primary_category: index(meta.encoder.primary_category),
    };
  }

  private row(set: FeatureSet, v: StartupInput): number[] {
    const numeric: Record<string, number> = {
      founded_year: v.founded_year,
      time_to_first_funding_days: v.time_to_first_funding_days,
      funding_total_usd_log1p: Math.log1p(v.funding_total_usd),
      funding_rounds: v.funding_rounds,
      funding_span_days: v.funding_span_days,
    };
    // A value the encoder never saw becomes -1, as in training.
    return [
      ...this.meta.models[set].numeric.map((k) => numeric[k]),
      this.codes.country_code.get(v.country_code) ?? -1,
      this.codes.region.get(v.region) ?? -1,
      this.codes.primary_category.get(v.primary_category) ?? -1,
    ];
  }

  /** Calibrated probability that the company was later acquired or went public. */
  predict(set: FeatureSet, v: StartupInput): number {
    const m = this.meta.models[set];
    return interpolate(m.iso.x, m.iso.y, margin(this.trees[set], m.baseline, this.row(set, v)));
  }

  /** What pushed the raw score up or down, in log-odds, in the model's input order. */
  explain(set: FeatureSet, v: StartupInput): { input: string; value: number }[] {
    const names = [...this.meta.models[set].numeric, 'country_code', 'region', 'primary_category'];
    return shapley(this.trees[set], this.row(set, v)).map((value, i) => ({ input: names[i], value }));
  }
}

export async function loadStartupModel(base = '/data/'): Promise<StartupModel> {
  const get = async (name: string) => {
    const res = await fetch(base + name);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    return res;
  };
  const [meta, clean, full] = await Promise.all([
    get('startup-model.json').then((r) => r.json()),
    get('startup-clean.bin').then((r) => r.arrayBuffer()),
    get('startup-full.bin').then((r) => r.arrayBuffer()),
  ]);
  return new StartupModel(meta, { clean, full });
}
