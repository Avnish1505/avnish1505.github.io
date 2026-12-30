// Serves Pyodide (Python on WebAssembly) from this site for the /try/ demo.
// The files come from the npm package at build time, so nothing large is committed
// and visitors never load a third-party CDN.
import fs from 'node:fs';
import path from 'node:path';

const FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];

export default function pyodide() {
  return {
    name: 'copy-pyodide',
    hooks: {
      'astro:config:setup': ({ logger }) => {
        const from = path.resolve('node_modules/pyodide');
        const to = path.resolve('public/pyodide');
        fs.mkdirSync(to, { recursive: true });
        for (const f of FILES) fs.copyFileSync(path.join(from, f), path.join(to, f));
        logger.info(`copied ${FILES.length} files to public/pyodide`);
      },
    },
  };
}
