// Runs after `ng build` on the output in dist/cnc-service/browser:
// 1. writes sitemap.xml (with hreflang alternates) and robots.txt;
// 2. writes 404.html (the client-rendered app), so unknown addresses show the site's own "page not found" page;
// 3. adds a Content-Security-Policy to every page, allowing only the inline scripts that page really contains (by hash).
// Reads the site URL, languages and pages from src/app/core/site.ts and the API URL from the environment file,
// so there is one source of truth.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const site = read('../src/app/core/site.ts');
const url = site.match(/url:\s*'([^']+)'/)[1].replace(/\/$/, '');
const langs = [...site.match(/LANGS = \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
const pagesBlock = site.match(/PAGES = \[([\s\S]*?)\] as const/)[1];
const paths = [...pagesBlock.matchAll(/path:\s*'([^']*)'/g)].map((m) => m[1])
  // The tracking page is personal: no value in search results
  .filter((p) => p !== 'suivi');
const apiUrl = new URL(read('../src/environments/environment.ts').match(/apiUrl:\s*'([^']+)'/)[1]).origin;

const out = fileURLToPath(new URL('../dist/cnc-service/browser/', import.meta.url));
if (!existsSync(out)) {
  console.error('Build output not found:', out);
  process.exit(1);
}

// ---------- 1. sitemap.xml + robots.txt ----------
const loc = (lang, path) => `${url}/${lang}${path ? `/${path}` : ''}`;
const today = new Date().toISOString().slice(0, 10);
const entries = paths.flatMap((path) =>
  langs.map((lang) => {
    const alternates = langs
      .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${loc(l, path)}"/>`)
      .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${loc('fr', path)}"/>`)
      .join('\n');
    return `  <url>\n    <loc>${loc(lang, path)}</loc>\n${alternates}\n    <lastmod>${today}</lastmod>\n    <priority>${path === '' ? '1.0' : path === 'demande' ? '0.9' : '0.8'}</priority>\n  </url>`;
  }),
);

writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`,
);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${url}/sitemap.xml\n`);
console.log(`sitemap.xml: ${entries.length} URLs (${langs.join(', ')}) + robots.txt`);

// ---------- 2. 404.html ----------
// Vercel serves it (with status 404) for any address without a file; the app then shows its "page not found".
copyFileSync(join(out, 'index.csr.html'), join(out, '404.html'));
console.log('404.html: copy of index.csr.html');

// ---------- 3. Content-Security-Policy ----------
// frame-ancestors cannot be set in a <meta> tag: it is sent as a header (vercel.json), with X-Frame-Options.
const policy = (scriptHashes) =>
  [
    "default-src 'self'",
    `script-src 'self' ${scriptHashes.map((h) => `'sha256-${h}'`).join(' ')}`.trim(),
    // Angular puts component styles and a few style attributes inline
    "style-src 'self' 'unsafe-inline'",
    // OpenStreetMap tiles for the map where customers place their factory
    "img-src 'self' data: blob: https://tile.openstreetmap.org",
    "font-src 'self'",
    // Nominatim (OpenStreetMap) finds the typed address on that map
    `connect-src 'self' ${apiUrl} https://nominatim.openstreetmap.org`,
    // The Google map, loaded only when the visitor asks for it
    'frame-src https://www.google.com',
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

/** Inline scripts the browser runs (JSON data blocks such as ng-state and JSON-LD are not run, so need no hash). */
const inlineScriptHashes = (html) =>
  [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs = '']) => !/\ssrc=/i.test(attrs))
    .filter(([, attrs = '']) => {
      const type = attrs.match(/\stype=["']?([^"'\s>]+)/i)?.[1]?.toLowerCase();
      return !type || type === 'text/javascript' || type === 'module' || type === 'application/javascript';
    })
    .map(([, , body]) => createHash('sha256').update(body, 'utf8').digest('base64'));

const htmlFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? htmlFiles(path) : name.endsWith('.html') ? [path] : [];
  });

let pages = 0;
for (const file of htmlFiles(out)) {
  let html = readFileSync(file, 'utf8');
  if (html.includes('http-equiv="Content-Security-Policy"')) continue; // already done (build run twice)
  const hashes = [...new Set(inlineScriptHashes(html))];
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy(hashes)}">`;
  // Right after <meta charset>, before any script, so the policy covers them all
  const charset = html.match(/<meta charset=[^>]*>/i);
  if (!charset) throw new Error(`No <meta charset> in ${file}`);
  html = html.replace(charset[0], `${charset[0]}\n  ${meta}`);
  writeFileSync(file, html);
  pages++;
}
console.log(`Content-Security-Policy added to ${pages} pages (API: ${apiUrl})`);
