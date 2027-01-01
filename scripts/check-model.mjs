// The model in the playground must answer exactly like the scikit-learn model it was exported from.
// scripts/fixtures/startup-parity.json holds 300 random inputs with scikit-learn's probabilities, and the
// shap library's contributions for the first 60.
import fs from 'node:fs';
import { StartupModel } from '../src/scripts/startup-model.ts';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url));
const buf = (p) => { const b = read(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

const model = new StartupModel(JSON.parse(read('public/data/startup-model.json')), {
  clean: buf('public/data/startup-clean.bin'),
  full: buf('public/data/startup-full.bin'),
});
const { rows, want, shap } = JSON.parse(read('scripts/fixtures/startup-parity.json'));

let worst = 0, worstShap = 0;
for (const set of ['clean', 'full']) {
  rows.forEach((r, i) => {
    const got = model.predict(set, { ...r, funding_total_usd: Math.expm1(r.funding_total_usd_log1p) });
    worst = Math.max(worst, Math.abs(got - want[set][i]));
  });
  shap[set].forEach((values, i) => {
    const input = { ...rows[i], funding_total_usd: Math.expm1(rows[i].funding_total_usd_log1p) };
    model.explain(set, input).forEach((c, f) => { worstShap = Math.max(worstShap, Math.abs(c.value - values[f])); });
  });
}
if (!(worst < 1e-9)) {
  console.error(`✗ The browser port differs from scikit-learn by up to ${worst}`);
  process.exit(1);
}
if (!(worstShap < 1e-4)) {
  console.error(`✗ The explanations differ from the shap library by up to ${worstShap}`);
  process.exit(1);
}
console.log(`✓ The explanations match the shap library (largest difference ${worstShap.toExponential(1)} log-odds).`);
console.log(`✓ The browser port matches scikit-learn on ${rows.length} inputs for both models (largest difference ${worst.toExponential(1)}).`);
