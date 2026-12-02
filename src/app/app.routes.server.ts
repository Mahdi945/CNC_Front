import { RenderMode, ServerRoute } from '@angular/ssr';
import { LANGS, PAGES } from './core/site';

const langParams = async () => LANGS.map((lang) => ({ lang }));

/**
 * Every public page is prerendered in every language at build time (real HTML for Google).
 * The admin area and unknown addresses are rendered in the browser.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  ...PAGES.map(
    (p): ServerRoute => ({
      path: p.path ? `:lang/${p.path}` : ':lang',
      renderMode: RenderMode.Prerender,
      getPrerenderParams: langParams,
    }),
  ),
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Client },
];
