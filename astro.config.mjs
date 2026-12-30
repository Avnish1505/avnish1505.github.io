import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import pyodide from './src/integrations/pyodide.mjs';

// Change this one line when the custom domain is live.
export default defineConfig({
  site: 'https://avnish1505.github.io',
  integrations: [sitemap(), pyodide()],
  build: { format: 'directory' },
  // Keep source whitespace: with compression on, a line that ends in a word and a
  // next line that starts with a tag get glued together ("adds,<em>u</em>").
  compressHTML: false,
});
