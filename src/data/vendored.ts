// The Python behind the live demos, and the exact commits it is copied from.
// scripts/check-claims.mjs compares each local copy with GitHub byte for byte.
const omit = (name: string) => ({ local: `src/vendor/omitbench/${name}`, path: `omitbench/${name}` });
const analyzer = (name: string) => ({ local: `src/vendor/aegisops/integrity_analyzer/${name}`, path: `aegisops/integrity_analyzer/${name}` });

export const vendored = {
  omitbench: {
    repo: 'Omitbench',
    sha: '03cddf997584a246b5c68a757f69ad703001a0be',
    dir: 'omitbench',
    files: [
      ...['__init__.py', 'evidence.py', 'mutate.py', 'detectors.py', 'gate.py'].map(omit),
      { local: 'src/vendor/omitbench/baseline_t6.json', path: 'results/baseline_t6.json' },
    ],
  },
  analyzer: {
    repo: 'aegisops-ai',
    sha: '5e81f3a7440495df397cd81ece468a9f92cf821a',
    dir: 'aegisops/integrity_analyzer',
    files: [
      { local: 'src/vendor/aegisops/__init__.py', path: 'aegisops/__init__.py' },
      ...['__init__.py', 'models.py', 'scaffold_detector.py', 'wiring_checker.py'].map(analyzer),
    ],
  },
};
