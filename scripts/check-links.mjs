// Checks every link in the built site. Run after `npm run build`.
//
//   internal  the page or file must exist in dist/, and so must the #anchor
//   external  404, 410 and dead hosts fail. A site that blocks bots (403, 429, 999) is
//             listed and does not fail the run, because that says nothing about the link.
//
//   node scripts/check-links.mjs            everything
//   node scripts/check-links.mjs --internal no network

import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const SITE = 'https://avnish1505.github.io';
const internalOnly = process.argv.includes('--internal');
const decode = (s) => s.replaceAll('&amp;', '&').replaceAll('&#38;', '&');

const pages = fs.readdirSync(DIST, { recursive: true }).filter((f) => f.endsWith('.html'));
if (!pages.length) throw new Error('no pages in dist/: run npm run build first');
const html = new Map(pages.map((p) => [path.join(DIST, p), fs.readFileSync(path.join(DIST, p), 'utf8')]));
const ids = new Map([...html].map(([f, t]) => [f, new Set([...t.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1])))]));

const resolve = (pathname) => {
  const base = path.join(DIST, decodeURIComponent(pathname));
  return [base, path.join(base, 'index.html')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
};

const failures = [];
const external = new Map();
let internal = 0;
for (const [file, text] of html) {
  const from = '/' + path.relative(DIST, file).replace(/index\.html$/, '');
  for (const m of text.matchAll(/\s(?:href|src|content)="([^"]+)"/g)) {
    const link = decode(m[1]);
    if (!/^(https?:\/\/|\/|#)/.test(link) || (m[0].trim().startsWith('content') && !link.startsWith('http'))) continue;
    const url = new URL(link, SITE + from);
    const target = url.origin === SITE ? resolve(url.pathname) : undefined;
    // Project blogs live on the same host in other repos, so an absolute URL that isn't in dist/ is external.
    if (target || (url.origin === SITE && !link.startsWith('http'))) {
      internal++;
      if (!target) failures.push(`${from}: ${link} is not in the build`);
      else if (url.hash && target.endsWith('.html') && !ids.get(target).has(decodeURIComponent(url.hash.slice(1)))) failures.push(`${from}: ${link} has no such anchor`);
    } else {
      url.hash = '';
      if (!external.has(url.href)) external.set(url.href, from);
    }
  }
}

// Follows redirects and keeps cookies on the way. Streamlit sends every new visitor through a page that sets
// one, and without it the redirects go round in a circle.
async function open(start) {
  const jar = new Map(); // host and name to value, so a newer cookie replaces the older one
  let url = new URL(start);
  for (let hop = 0; hop < 12; hop++) {
    const mine = [...jar.values()].filter((c) => url.hostname === c.host || url.hostname.endsWith(`.${c.host}`)).map((c) => c.pair);
    const res = await fetch(url, {
      redirect: 'manual',
      headers: { 'user-agent': 'Mozilla/5.0 (link check for avnish1505.github.io)', ...(mine.length && { cookie: mine.join('; ') }) },
      signal: AbortSignal.timeout(20_000),
    });
    const next = res.headers.get('location');
    if (res.status < 300 || res.status >= 400 || !next) return res;
    await res.body?.cancel();
    for (const c of res.headers.getSetCookie()) {
      const host = c.match(/;\s*domain=\.?([^;]+)/i)?.[1].trim() ?? url.hostname;
      const pair = c.split(';')[0], key = `${host} ${pair.split('=')[0]}`;
      if (/;\s*max-age=0\b/i.test(c)) jar.delete(key); else jar.set(key, { host, pair });
    }
    url = new URL(next, url);
  }
  throw Object.assign(new Error(), { name: 'too many redirects' });
}

async function status(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await open(url);
      await res.body?.cancel();
      if (res.status >= 200 && res.status < 500) return res.status;
      if (attempt === 2) return res.status || 'no response';
    } catch (err) {
      if (attempt === 2) return err.cause?.code ?? err.name;
    }
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
}

const blocked = [];
if (!internalOnly) {
  const queue = [...external];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let next; (next = queue.shift()); ) {
      const [url, from] = next;
      const s = await status(url);
      if (s === 404 || s === 410 || typeof s === 'string') failures.push(`${from}: ${url} (${s})`);
      else if (s >= 400) blocked.push(`${url} (${s})`);
    }
  }));
}

if (blocked.length) console.log(`Could not check ${blocked.length} external links, the site refused:\n  ${blocked.join('\n  ')}`);
if (failures.length) {
  console.error(`\n✗ ${failures.length} broken link(s):\n  - ${failures.join('\n  - ')}`);
  process.exit(1);
}
console.log(`✓ ${internal} internal links${internalOnly ? '' : ` and ${external.size - blocked.length} external links`} work on ${pages.length} pages.`);
