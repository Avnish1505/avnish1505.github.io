// The detector files behind /try/, and the exact commit they are copied from.
// scripts/check-claims.mjs compares each local copy with GitHub byte for byte.
export const vendored = {
  repo: 'Omitbench',
  sha: '03cddf997584a246b5c68a757f69ad703001a0be',
  files: [
    { local: 'src/vendor/omitbench/__init__.py', path: 'omitbench/__init__.py' },
    { local: 'src/vendor/omitbench/evidence.py', path: 'omitbench/evidence.py' },
    { local: 'src/vendor/omitbench/mutate.py', path: 'omitbench/mutate.py' },
    { local: 'src/vendor/omitbench/detectors.py', path: 'omitbench/detectors.py' },
    { local: 'src/vendor/omitbench/gate.py', path: 'omitbench/gate.py' },
    { local: 'src/vendor/omitbench/baseline_t6.json', path: 'results/baseline_t6.json' },
  ],
} as const;
