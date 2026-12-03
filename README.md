# CNC Service — website (frontend)

Website of **CNC Service / Mongi Bey**: repair, maintenance and programming of CNC and industrial machines in Tunisia.
Angular 22, prerendered to static HTML in French, Arabic (RTL) and English, with light and dark themes, a 3D machine (three.js) and an admin area.

The API lives in the sibling repo [CNC_Back](https://github.com/Mahdi945/CNC_Back).

## Run locally

```bash
npm install
npm start            # http://localhost:4200, calls the API on http://localhost:3000
```

Start the backend first (see CNC_Back/README.md). The admin area is at `/admin`.

## Build

```bash
npm run build        # dist/cnc-service/browser + sitemap.xml, robots.txt, 404.html and a Content-Security-Policy per page (scripts/postbuild.mjs)
npm run preview      # serve the build on http://localhost:4000
```

Every public page is prerendered for `/fr`, `/ar` and `/en`, with its title, description, canonical, hreflang, Open Graph and JSON-LD.
`/admin` is client-only and is served from `index.csr.html` (see `vercel.json`).

## Where to change things

| What | File |
|---|---|
| Phone, e-mail, address, social links, site URL | `src/app/core/site.ts` |
| Texts (one file per language) | `src/app/core/i18n/fr.ts`, `ar.ts`, `en.ts` |
| Services, machine types, gallery photos | `src/app/core/content.ts` |
| Photos (WebP, 480/960/1600 px wide) | `public/images/` |
| Colours, fonts, buttons, cards | `src/styles.css` |
| The 3D machine | `src/app/pages/home/machine-scene.ts` |
| Backend URL | `src/environments/environment.ts` (production), `environment.development.ts` (local) |

When the site gets its own domain, change `url` in `site.ts` (used for canonical links, hreflang and the sitemap) and `SITE_URL` / `CORS_ORIGINS` in the backend.

## Deploy (Vercel)

Import the repo; `vercel.json` already sets the build command, output folder, `/` → `/fr` redirect and the `/admin` rewrite.
