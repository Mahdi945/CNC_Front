import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Routes } from '@angular/router';
import { I18n } from './core/i18n/i18n.service';
import { DEFAULT_LANG, isLang } from './core/site';
import { PublicLayout } from './layout/public-layout';

/** Only /fr, /ar and /en are language sections. */
const isLangSegment: CanMatchFn = (_route, segments) => isLang(segments[0]?.path);

/** Applies the language of the URL (texts, <html lang>, right-to-left for Arabic). */
const applyLang: CanActivateFn = (route) => inject(I18n).use(route.params['lang'] ?? DEFAULT_LANG);

const pages: Routes = [
  { path: '', data: { page: 'home', path: '' }, loadComponent: () => import('./pages/home/home').then((m) => m.Home) },
  { path: 'services', data: { page: 'services', path: 'services' }, loadComponent: () => import('./pages/services/services').then((m) => m.ServicesPage) },
  { path: 'realisations', data: { page: 'work', path: 'realisations' }, loadComponent: () => import('./pages/gallery/gallery').then((m) => m.GalleryPage) },
  { path: 'a-propos', data: { page: 'about', path: 'a-propos' }, loadComponent: () => import('./pages/about/about').then((m) => m.AboutPage) },
  { path: 'contact', data: { page: 'contact', path: 'contact' }, loadComponent: () => import('./pages/contact/contact').then((m) => m.ContactPage) },
  { path: 'demande', data: { page: 'request', path: 'demande' }, loadComponent: () => import('./pages/request/request').then((m) => m.RequestPage) },
  { path: 'suivi', data: { page: 'track', path: 'suivi' }, loadComponent: () => import('./pages/track/track').then((m) => m.TrackPage) },
  { path: '**', data: { page: 'notFound' }, loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound) },
];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: DEFAULT_LANG },
  { path: 'admin', loadChildren: () => import('./admin/admin.routes').then((m) => m.adminRoutes) },
  { path: ':lang', canMatch: [isLangSegment], canActivate: [applyLang], component: PublicLayout, children: pages },
  // Any other address: "page not found" in the default language
  { path: '**', canActivate: [applyLang], component: PublicLayout, children: [pages[pages.length - 1]] },
];
