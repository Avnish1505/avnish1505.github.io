// What the threshold playground shows for one model at one threshold. The page uses it at build time for
// the opening chart, and the browser uses it again for every change.

export interface Scores {
  malignant: number[];
  scale: number;
  labels: string;
  models: Record<string, { threshold: number; scores: number[] }>;
}
export interface Shape {
  tag: 'line' | 'rect' | 'text';
  attrs: Record<string, string | number>;
  text?: string;
}

/** The slider runs over log-odds, so small probabilities get as much room as large ones. */
export const LO = -9.2, HI = 6.9;
export const logit = (p: number) => Math.log(p / (1 - p));
export const expit = (z: number) => 1 / (1 + Math.exp(-z));

const W = 1000, BINS = 58;
const x = (z: number) => ((Math.min(HI, Math.max(LO, z)) - LO) / (HI - LO)) * W;
const round = (n: number) => Math.round(n * 10) / 10;
const thousands = (n: number) => n.toLocaleString('en-US');
// "an 8.1%", "an 11%" and "an 18%", but "a 21%".
const nice = (p: number) => (p < 0.1 ? `a ${(p * 100).toFixed(1)}%` : `a ${Math.round(p * 100)}%`).replace(/^a (8|11|18|8\d)(\.|%)/, 'an $1$2');

export function thresholdView(d: Scores) {
  const bad = [...d.labels].map((c) => d.malignant.includes(Number(c)));
  const total = bad.filter(Boolean).length;

  const count = (name: string, cut: number) => {
    let miss = 0, wrong = 0;
    d.models[name].scores.forEach((s, i) => {
      const flagged = s >= cut;
      if (bad[i] && !flagged) miss++;
      if (!bad[i] && flagged) wrong++;
    });
    return { miss, wrong, caught: total - miss };
  };
  // The fewest harmless lesions the other version would flag without missing more.
  const match = (name: string, miss: number) => {
    const s = d.models[name].scores.filter((_, i) => bad[i]).sort((a, b) => a - b);
    return count(name, s[miss]).wrong;
  };

  function read(model: string, z: number) {
    const p = expit(z), cut = Math.round(p * d.scale), r = count(model, cut);
    const other = model === 'v2' ? 'v1' : 'v2', name = other === 'v1' ? 'version 1' : 'version 2';
    const chosen = cut === Math.round(d.models[model].threshold * d.scale);
    return {
      at: nice(p),
      spoken: `${(p * 100).toFixed(1)} percent`,
      miss: String(r.miss),
      wrong: thousands(r.wrong),
      ratio: r.caught ? (r.wrong / r.caught).toFixed(2) : '–',
      chosen,
      half: cut === d.scale / 2,
      says: r.miss >= total
        ? 'Nothing malignant is flagged any more.'
        : `${chosen ? 'This is the threshold I fixed before seeing these images. ' : ''}To miss no more than ${r.miss}, ${name} would have to flag ${thousands(match(other, r.miss))} benign lesions, against ${thousands(r.wrong)} here.`,
    };
  }

  /** A phone gets a taller drawing with bigger type. The two shapes are also in the component's CSS. */
  function draw(model: string, z: number, phone: boolean): { box: string; shapes: Shape[] } {
    const cut = Math.round(expit(z) * d.scale);
    const { scores } = d.models[model];
    const MID = phone ? 212 : 138, H = phone ? 160 : 112, END = MID + H + (phone ? 52 : 42);

    // Bins end on the threshold, so no bar mixes flagged and unflagged lesions.
    const width = (HI - LO) / BINS;
    const bins = new Map<number, { m: number; b: number }>();
    scores.forEach((s, i) => {
      const at = Math.min(HI - 1e-6, Math.max(LO, logit(Math.min(0.99999, Math.max(0.00001, s / d.scale)))));
      const k = s >= cut ? Math.max(0, Math.floor((at - z) / width)) : Math.min(-1, Math.floor((at - z) / width));
      const bin = bins.get(k) ?? { m: 0, b: 0 };
      if (bad[i]) bin.m++; else bin.b++;
      bins.set(k, bin);
    });

    // Everything under 0.01% shares the last bar on the left. It is cut off and labelled, or it would flatten the rest.
    const first = Math.min(...bins.keys()), final = Math.max(...bins.keys());
    const inner = [...bins].filter(([k]) => k !== first && k !== final).map(([, b]) => b);
    const top = Math.max(1, ...inner.map((b) => b.m)), low = Math.max(1, ...inner.map((b) => b.b));
    const bars: Shape[] = [];
    for (const [k, b] of bins) {
      const x0 = x(z + k * width), w = Math.max(1, x(z + (k + 1) * width) - x0 - 2), flagged = k >= 0;
      const size = (n: number, most: number) => Math.min(H, Math.max(2, (n / most) * H));
      if (b.m) {
        const h = size(b.m, top);
        bars.push({ tag: 'rect', attrs: { class: flagged ? 'hit' : 'wrong', x: round(x0 + 1), y: round(MID - h - 1), width: round(w), height: round(h) } });
      }
      if (b.b) {
        bars.push({ tag: 'rect', attrs: { class: flagged ? 'wrong' : 'ok', x: round(x0 + 1), y: MID + 1, width: round(w), height: round(size(b.b, low)) } });
        if (b.b > low) bars.push({ tag: 'text', attrs: { x: round(x0 + w + 8), y: MID + H - 2 }, text: `${b.b} under 0.01%` });
      }
    }
    const cutX = round(x(z));
    return {
      box: `0 0 ${W} ${END + 8}`,
      shapes: [
        { tag: 'line', attrs: { class: 'axis', x1: 0, x2: W, y1: MID, y2: MID } },
        ...bars,
        { tag: 'line', attrs: { class: 'cut', x1: cutX, x2: cutX, y1: 0, y2: MID + H + 8 } },
        { tag: 'text', attrs: { class: 'side', x: 0, y: phone ? 30 : 18 }, text: 'Malignant lesions' },
        { tag: 'text', attrs: { class: 'side', x: W, y: MID + H - 2, 'text-anchor': 'end' }, text: 'Benign lesions' },
        ...(phone ? [0.001, 0.1, 0.9] : [0.001, 0.01, 0.1, 0.5, 0.9, 0.99]).map((t): Shape => (
          { tag: 'text', attrs: { x: round(x(logit(t))), y: END, 'text-anchor': 'middle' }, text: `${+(t * 100).toFixed(1)}%` }
        )),
      ],
    };
  }

  return { read, draw };
}
