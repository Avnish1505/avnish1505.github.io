// Finds the line each architecture node points at, and writes src/data/architecture.lines.json.
//   node scripts/pin-architecture.mjs           update the file
//   node scripts/pin-architecture.mjs --check   fail if the file is out of date (CI)
import fs from 'node:fs';
import { systems } from '../src/data/architecture.ts';

const OUT = new URL('../src/data/architecture.lines.json', import.meta.url);
const files = new Map();
async function text(url) {
  if (!files.has(url)) {
    files.set(url, fetch(url).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
      return r.text();
    }));
  }
  return files.get(url);
}

const lines = {}, problems = [];
for (const s of systems) {
  const ids = new Set(s.nodes.map((n) => n.id));
  for (const [a, b] of s.edges) if (!ids.has(a) || !ids.has(b)) problems.push(`${s.key}: edge ${a} to ${b} names a node that isn't there`);
  for (const n of s.nodes) {
    try {
      const at = (await text(`https://raw.githubusercontent.com/Avnish1505/${s.repo}/${s.sha}/${n.path}`))
        .split('\n').findIndex((l) => l.includes(n.find));
      if (at < 0) problems.push(`${s.key}/${n.id}: "${n.find}" is not in ${n.path}`);
      else lines[`${s.key}/${n.id}`] = at + 1;
    } catch (err) {
      problems.push(`${s.key}/${n.id}: ${err.message}`);
    }
  }
}

const json = JSON.stringify(lines, null, 2) + '\n';
if (process.argv.includes('--check') && !problems.length && fs.readFileSync(OUT, 'utf8') !== json) {
  problems.push('architecture.lines.json is out of date. Run npm run pin:architecture.');
}
if (problems.length) {
  console.error(`\n✗ ${problems.length} architecture problem(s):\n`);
  for (const p of problems) console.error('  - ' + p);
  process.exit(1);
}
if (!process.argv.includes('--check')) fs.writeFileSync(OUT, json);
console.log(`✓ ${Object.keys(lines).length} architecture nodes point at a real line of code.`);
