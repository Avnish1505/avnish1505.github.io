// Curly quotes and apostrophes for the whole site, applied to text only. Code, scripts, form fields and
// attributes are left exactly as written.
import { defineMiddleware } from 'astro:middleware';

const WHOLE = /<!--[\s\S]*?-->|<(pre|code|script|style|textarea|svg|math|title)\b[^>]*>[\s\S]*?<\/\1>|<[^>]*>|[^<]+/gi;
const BLOCK = /^<\/?(p|li|h[1-6]|div|dt|dd|td|th|figcaption|summary|button|label|section)\b/i;

export function curl(html: string): string {
  let before = ' '; // the last character of text, carried across inline tags
  return html.replace(WHOLE, (part, skipped) => {
    if (skipped) { before = 'x'; return part; }
    if (part.startsWith('<')) {
      if (BLOCK.test(part)) before = ' ';
      return part;
    }
    let out = '';
    for (const ch of part.replace(/&#39;/g, "'").replace(/&#34;|&quot;/g, '"')) {
      const opens = /[\s([{\u2014\u201c\u2018]/.test(before);
      out += ch === "'" ? (opens ? '\u2018' : '\u2019') : ch === '"' ? (opens ? '\u201c' : '\u201d') : ch;
      before = ch;
    }
    return out;
  });
}

export const onRequest = defineMiddleware(async (_, next) => {
  const res = await next();
  if (!res.headers.get('content-type')?.includes('text/html')) return res;
  return new Response(curl(await res.text()), { status: res.status, headers: res.headers });
});
