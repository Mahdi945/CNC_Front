// Writes sitemap.xml (with hreflang alternates) into the build output.
// Reads the site URL, languages and pages from src/app/core/site.ts so there is one source of truth.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const site = readFileSync(new URL('../src/app/core/site.ts', import.meta.url), 'utf8');
const url = site.match(/url:\s*'([^']+)'/)[1].replace(/\/$/, '');
const langs = [...site.match(/LANGS = \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
const pagesBlock = site.match(/PAGES = \[([\s\S]*?)\] as const/)[1];
const paths = [...pagesBlock.matchAll(/path:\s*'([^']*)'/g)].map((m) => m[1])
  // The tracking page is personal: no value in search results
  .filter((p) => p !== 'suivi');

const out = new URL('../dist/cnc-service/browser/', import.meta.url);
if (!existsSync(out)) {
  console.error('Build output not found:', out.pathname);
  process.exit(1);
}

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

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`;
writeFileSync(new URL('sitemap.xml', out), xml);
writeFileSync(
  new URL('robots.txt', out),
  `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${url}/sitemap.xml\n`,
);
console.log(`sitemap.xml: ${entries.length} URLs (${langs.join(', ')}) + robots.txt`);
