<div align="center">

# CNC Service — Website

**Repair, maintenance and programming of CNC and industrial machines in Tunisia**

[**Live site →** cnc-service-tunisie.vercel.app](https://cnc-service-tunisie.vercel.app)

![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-3D-000000?logo=threedotjs&logoColor=white)
![SSR](https://img.shields.io/badge/Prerendered-SSG-0b1526)
![i18n](https://img.shields.io/badge/i18n-FR%20%C2%B7%20AR%20(RTL)%20%C2%B7%20EN-f57c00)
![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white)

<img src="docs/screenshots/home-light.webp" alt="Home page of CNC Service with the 3D CNC machine" width="100%">

</div>

The website of **CNC Service / Mongi Bey**, an industrial electrician who has spent more than 20 years getting stopped CNC machines back into production. Companies use it to report a breakdown in two minutes, with photos and the alarm code. They then follow the repair online with a tracking number. Mongi Bey handles every request from his own admin area.

The API is in the sibling repository **[CNC_Back](https://github.com/Mahdi945/CNC_Back)**.

---

## Features

**For customers**

- **Report a breakdown in 3 steps**: machine, problem, contact details. Up to 5 photos, which are shrunk in the browser before upload (a 3–10 MB phone photo becomes about 200–600 KB). The customer chooses an urgency level ("Production stopped" is handled first) and the exact place of the job (one of the 24 governorates + street address).
- **Online tracking**: the tracking number (`CNC-XXXXXX`) plus the customer's e-mail or phone shows the progress, the planned visits and the messages Mongi Bey wrote for the customer.
- **Contact in one tap**: call, WhatsApp or e-mail from the "Contacter" menu, which slides up as a bottom sheet on phones.
- **Customer reviews**: customers rate finished jobs. A review appears on the home page only once Mongi Bey has approved it.
- **Three languages**: French, Arabic (fully right-to-left) and English, plus **light and dark themes**.
- **Interactive 3D machine** in the hero (three.js), live "open now" opening hours, and the CNC controls he works on (each one opens the form with that control already filled in).

**For the business (admin area, `/admin`)**

- **Dashboard**: key figures (open, urgent, average resolution time), requests per day and per machine type, tabs by status, search, filters and **Excel (CSV) export**.
- **Request page**: one-tap call / WhatsApp / e-mail / directions, the place of the job on a map, photos, history, on-site visits, a message for the customer, an optional e-mail notification and private notes.
- **Review moderation**: approve or hide customer reviews.
- **Website statistics** with no cookies: visitors, sources, pages, devices, countries, visit hours, contact clicks and the step-by-step funnel of the request form.

**Under the hood**

- **Every public page is prerendered** in all three languages: real HTML with its own title, description, canonical URL, `hreflang`, Open Graph tags and `LocalBusiness` JSON-LD.
- **Fast first paint**: only French is in the main bundle, and Arabic and English load on demand. Below-the-fold sections use incremental hydration (`@defer … hydrate on idle`). Images are responsive WebP, and the 3D scene never slows scrolling.
- **Per-page Content-Security-Policy**: generated at build time, it allows only the inline scripts each page really contains (by SHA-256 hash).
- **Accessible**: real `<dialog>` windows, a skip link, keyboard focus kept inside windows, and `prefers-reduced-motion` respected.

## Screenshots

> The admin screenshots use **demo data** (fictional companies and generated statistics).

| Dark theme | Arabic (right-to-left) |
|:---:|:---:|
| <img src="docs/screenshots/home-dark.webp" alt="Home page, dark theme"> | <img src="docs/screenshots/home-ar-dark.webp" alt="Home page in Arabic, right-to-left"> |
| **Breakdown report: 3-step form** | **Customer tracking page** |
| <img src="docs/screenshots/request-form.webp" alt="Request form, step 1"> | <img src="docs/screenshots/tracking.webp" alt="Tracking page with progress, history and a message"> |

<details open>
<summary><b>Admin: dashboard</b></summary>
<br>
<img src="docs/screenshots/admin-dashboard.webp" alt="Admin dashboard: key figures, charts and the list of requests">
</details>

<details>
<summary><b>Admin: a request</b></summary>
<br>
<img src="docs/screenshots/admin-request.webp" alt="Admin request page: machine, place on a map, photos, update panel, customer">
</details>

<details>
<summary><b>Admin: website statistics</b></summary>
<br>
<img src="docs/screenshots/admin-stats.webp" alt="Website statistics: visitors per day, sources, pages, form funnel, devices, countries">
</details>

<details>
<summary><b>On a phone</b></summary>
<br>
<p align="center"><img src="docs/screenshots/mobile.webp" alt="Home page and contact menu on a phone" width="520"></p>
</details>

## Tech stack

| | |
|---|---|
| Framework | Angular 22 (standalone components, signals, zoneless change detection), `@angular/ssr` prerendering |
| Language | TypeScript 6 |
| 3D | three.js (procedural CNC machine, lazy-loaded) |
| Icons and fonts | Lucide; Inter, Space Grotesk, IBM Plex Sans Arabic (self-hosted) |
| Backend | [CNC_Back](https://github.com/Mahdi945/CNC_Back): Express, MongoDB, Nodemailer |
| Hosting | Vercel (static output + rewrites and security headers in `vercel.json`) |

## How it works

```mermaid
flowchart LR
  subgraph Browser
    P["Public pages<br/>/fr · /ar · /en"]
    A["Admin area<br/>/admin (client-only)"]
  end
  subgraph Vercel
    S["Static prerendered HTML<br/>+ sitemap, robots, 404, CSP"]
    API["CNC_Back API<br/>(serverless)"]
  end
  DB[("MongoDB<br/>requests · photos · reviews · visits")]
  M["Gmail<br/>e-mails"]
  P -- loads --> S
  A -- loads --> S
  P -- "request · tracking · reviews · stats" --> API
  A -- "JWT" --> API
  API --> DB
  API --> M
```

- **Routing.** Public pages live under `/:lang/…`, and a guard accepts only `fr`, `ar` or `en`. `app.routes.server.ts` prerenders every page of `PAGES` (in `core/site.ts`) in every language. `/admin` is rendered in the browser and served from `index.csr.html`.
- **Texts.** `core/i18n/fr.ts` is the reference dictionary and exports the `Dict` type. `en.ts` and `ar.ts` must have the same keys, so a missing translation fails the build. Templates read `t().section.key`.
- **Post-build.** `scripts/postbuild.mjs` writes `sitemap.xml` (with `hreflang` alternates), `robots.txt`, `404.html` and the per-page CSP. It reads the site URL, languages and pages from `core/site.ts`, and the API URL from `environments/environment.ts`, so they are declared once.

## Getting started

Requirements: **Node 24**. To use the request form, tracking and admin locally, start [CNC_Back](https://github.com/Mahdi945/CNC_Back) first.

```bash
npm install
npm start            # http://localhost:4200, calls the API on http://localhost:3000
npm run build        # dist/cnc-service/browser, plus sitemap, robots, 404 and CSP (scripts/postbuild.mjs)
npm run preview      # serves the build on http://localhost:4000
```

The admin area is at `/admin`. Its login is set on the backend (`npm run setup-admin` in CNC_Back).

## Where to change things

| What | File |
|---|---|
| Phone, e-mail, address, opening hours, social links, site URL | `src/app/core/site.ts` |
| Texts (one file per language) | `src/app/core/i18n/fr.ts`, `ar.ts`, `en.ts` |
| Services, machine types, photos | `src/app/core/content.ts` |
| Photos (WebP, 480 / 960 / 1600 px wide) | `public/images/` |
| Colours, fonts, buttons, cards | `src/styles.css` |
| The 3D machine | `src/app/pages/home/machine-scene.ts` |
| Backend URL | `src/environments/environment.ts` (production), `environment.development.ts` (local) |
| Allowed external origins (CSP) | `scripts/postbuild.mjs` |

If the site moves to its own domain, change `url` in `site.ts`, and `SITE_URL` / `CORS_ORIGINS` in the backend.

## Project structure

```
src/app/
├── core/        site config, content, i18n (fr · ar · en), SEO, theme, API and analytics services
├── layout/      header, footer, public layout
├── pages/       home (incl. 3D scene), services, about, contact, request (form), track, not-found
├── admin/       login, dashboard, request page, reviews, statistics (French only)
└── shared/      icons, logo, contact menu, modal, reviews, opening hours, photo shrinking…
scripts/postbuild.mjs   sitemap · robots · 404 · Content-Security-Policy
vercel.json             redirects, rewrites (/admin, 404) and security headers
```

## Deployment

The site is deployed on **Vercel**. `vercel.json` sets the build command, the output folder, the `/` → `/fr` redirect, the `/admin` and 404 rewrites, and the security headers (HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, …). Every push to `master` deploys.
