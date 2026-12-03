import { DestroyRef, Injectable, PLATFORM_ID, inject } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { environment } from '../../environments/environment';

/** Actions counted besides page views (same list as the backend's routes/visits.js) */
export type TrackedEvent = 'call' | 'whatsapp' | 'email' | 'form_step2' | 'form_step3' | 'form_sent' | 'track' | 'review_sent';

/** Set on this browser when the admin logs in: Mongi Bey's own visits are not counted */
export const NO_TRACK_KEY = 'cnc_no_track';
const VISIT_KEY = 'cnc_visit';

/**
 * Website statistics for the admin page. No cookie, nothing stored about the visitor:
 * each page view sends the page's path (and, for the first page of a visit, where the visitor came from).
 */
@Injectable({ providedIn: 'root' })
export class Analytics {
  private readonly doc = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly url = `${environment.apiUrl}/api/visits`;
  private started = false;
  private lastPath = '';
  /** Used when sessionStorage is blocked: only the first page of this tab counts as the start of a visit */
  private lastEntrySent = false;

  /** Called once by the public layout. */
  start(destroyRef: DestroyRef): void {
    if (!this.browser || this.started || !this.enabled()) return;
    this.started = true;
    if (this.router.navigated) this.view(this.router.url);
    const sub = this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => this.view(e.urlAfterRedirects));

    // Clicks on the phone number, WhatsApp and e-mail links anywhere on the page
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      const href = a?.getAttribute('href') ?? '';
      if (href.startsWith('tel:')) this.event('call');
      else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) this.event('whatsapp');
      else if (href.startsWith('mailto:')) this.event('email');
    };
    this.doc.addEventListener('click', onClick, { capture: true });
    destroyRef.onDestroy(() => {
      sub.unsubscribe();
      this.doc.removeEventListener('click', onClick, { capture: true });
      this.started = false;
    });
  }

  event(name: TrackedEvent): void {
    if (!this.browser || !this.enabled()) return;
    this.send({ k: 'event', e: name, p: this.path(this.router.url) });
  }

  private view(url: string): void {
    const path = this.path(url);
    if (path === this.lastPath || path.startsWith('/admin')) return;
    this.lastPath = path;
    const win = this.doc.defaultView!;
    let entry = false;
    try {
      entry = !win.sessionStorage.getItem(VISIT_KEY);
      win.sessionStorage.setItem(VISIT_KEY, '1');
    } catch {
      entry = !this.lastEntrySent;
    }
    this.lastEntrySent = true;
    const payload: Record<string, unknown> = { k: 'view', p: path };
    if (entry) {
      payload['n'] = true;
      payload['r'] = this.doc.referrer.slice(0, 300);
      const utm = new URL(win.location.href).searchParams.get('utm_source');
      if (utm) payload['u'] = utm.slice(0, 40);
    }
    this.send(payload);
  }

  private path(url: string): string {
    return url.split(/[?#]/)[0] || '/';
  }

  private enabled(): boolean {
    const win = this.doc.defaultView;
    try {
      if (win?.localStorage.getItem(NO_TRACK_KEY) === '1') return false;
    } catch {
      /* storage blocked: still count */
    }
    // Robots driving a browser say so
    return !win?.navigator.webdriver;
  }

  private send(payload: Record<string, unknown>): void {
    const body = JSON.stringify(payload);
    const nav = this.doc.defaultView?.navigator;
    try {
      // text/plain: a "simple" request, no CORS preflight; the answer is not needed
      if (nav?.sendBeacon?.(this.url, body)) return;
    } catch {
      /* fall back below */
    }
    fetch(this.url, { method: 'POST', body, keepalive: true, mode: 'no-cors', headers: { 'content-type': 'text/plain' } }).catch(() => undefined);
  }
}
