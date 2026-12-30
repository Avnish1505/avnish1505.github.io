// Loads Python (Pyodide, served from this site) and the vendored detectors, once per page.
// Code given to it is parsed by those detectors and never executed.
const files = import.meta.glob('../vendor/**/*.{py,json}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

// The only Python written for this site. Everything it calls is vendored, unmodified.
const GLUE = `
import ast, json, time
from pathlib import Path
from omitbench import detectors as D, gate as G
from aegisops.integrity_analyzer.models import ParsedModule, SourceFile
from aegisops.integrity_analyzer.wiring_checker import check_safety_wiring
BASELINE = json.load(open('/vendor/omitbench/baseline_t6.json'))

def wiring(path, code, checks, operations):
    parsed = ParsedModule(SourceFile(Path(path), code), ast.parse(code))
    found = check_safety_wiring(parsed, safety_critical_names=checks, operation_keywords=operations)
    return [{"function": f.function, "line": f.line, "mode": str(f.failure_mode), "reason": f.reason} for f in found]

def timed_wiring(path, code, checks, operations):
    t = time.perf_counter()
    found = wiring(path, code, json.loads(checks), json.loads(operations))
    return json.dumps({"findings": found, "ms": (time.perf_counter() - t) * 1000})

def check(plan, path, before, after, guards):
    guards = json.loads(guards)
    try:
        ast.parse(after)
        syntax = None
    except SyntaxError as e:
        syntax = f"line {e.lineno}: {e.msg}"
    reqs = G.parse_requirements(plan)
    b, a = {path: before.split("\\n")}, {path: after.split("\\n")}
    t = time.perf_counter()
    p1 = D.d_defined(plan, reqs, {}, a, {})
    symbols = [D.split(r)[1] for r in reqs]
    found = [] if syntax else wiring(path, after, guards, [s for s in symbols if s not in guards])
    ms = (time.perf_counter() - t) * 1000
    grep = D.d_grep(plan, reqs, b, a, {})
    unrec = G.unrecognized_items(plan)
    comment = G.render_comment({"omitted": [r for r in reqs if p1[r] == "OMITTED"], "unrecognized": unrec}, BASELINE)
    rows = [{"sym": s, "grep": grep[r], "p1": p1[r]} for r, s in zip(reqs, symbols)]
    return json.dumps({"rows": rows, "findings": found, "ms": ms, "comment": comment, "unrecognized": unrec, "syntax": syntax})
`;

export type Finding = { function: string; line: number; mode: string; reason: string };
export type Checked = {
  rows: { sym: string; grep: string; p1: string }[];
  findings: Finding[];
  ms: number;
  comment: string | null;
  unrecognized: string[];
  syntax: string | null;
};
export type Engine = {
  check(plan: string, path: string, before: string, after: string, guards: string[]): Checked;
  wiring(path: string, code: string, checks: string[], operations: string[]): { findings: Finding[]; ms: number };
};

let engine: Promise<Engine> | null = null;
export function loadEngine(): Promise<Engine> {
  engine ??= (async () => {
    const base = new URL('/pyodide/', location.href).href;
    const { loadPyodide } = await import(/* @vite-ignore */ `${base}pyodide.mjs`);
    const py = await loadPyodide({ indexURL: base });
    for (const [key, text] of Object.entries(files)) {
      const path = '/vendor/' + key.split('/vendor/')[1];
      py.FS.mkdirTree(path.slice(0, path.lastIndexOf('/')));
      py.FS.writeFile(path, text);
    }
    py.runPython("import sys; sys.path.insert(0, '/vendor')");
    py.runPython(GLUE);
    const check = py.globals.get('check');
    const wiring = py.globals.get('timed_wiring');
    return {
      check: (plan, path, before, after, guards) => JSON.parse(check(plan, path, before, after, JSON.stringify(guards))),
      wiring: (path, code, checks, operations) => JSON.parse(wiring(path, code, JSON.stringify(checks), JSON.stringify(operations))),
    };
  })();
  // Let a failed download be tried again.
  engine.catch(() => { engine = null; });
  return engine;
}
