import { ChangeDetectionStrategy, Component, DOCUMENT, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n/i18n.service';
import { Api, PublicRequest, RequestStatus } from '../../core/api.service';
import { Icon, IconName } from '../../shared/icon';
import type { Dict } from '../../core/i18n/fr';
import { Analytics } from '../../core/analytics.service';

/** Progress line: received, in progress (the label names the detail: visit planned, waiting for parts), finished */
const FLOW: RequestStatus[] = ['new', 'in_progress', 'done'];
const ICONS: Record<RequestStatus, IconName> = {
  new: 'inbox', scheduled: 'calendar-clock', in_progress: 'wrench', waiting_parts: 'package', done: 'circle-check', cancelled: 'ban',
};

@Component({
  selector: 'app-track-page',
  imports: [RouterLink, Icon],
  template: `
    <header class="page-hero bg-grid">
      <div class="container">
        <p class="eyebrow">{{ t().nav.track }}</p>
        <h1 class="h1">{{ t().track.title }}</h1>
        <p class="lead intro">{{ t().track.lead }}</p>
      </div>
    </header>

    <section class="section">
      <div class="container narrow">
        <form class="card search" (submit)="$event.preventDefault(); search()">
          <div class="field">
            <label for="code">{{ t().track.code }}</label>
            <input id="code" class="input mono" dir="ltr" placeholder="CNC-XXXXXX" autocomplete="off" required
              [value]="codeValue()" (input)="codeValue.set(val($event).toUpperCase())" maxlength="12" />
          </div>
          <div class="field">
            <label for="contact">{{ t().track.contact }}</label>
            <input id="contact" class="input" dir="ltr" autocomplete="email" required
              [value]="contactValue()" (input)="contactValue.set(val($event))" maxlength="120" />
          </div>
          <button class="btn btn--primary btn--lg" type="submit" [disabled]="loading() || !codeValue() || !contactValue()">
            <app-icon [name]="loading() ? 'loader' : 'search'" [class.spin]="loading()" />
            {{ loading() ? t().track.searching : t().track.submit }}
          </button>
        </form>

        @if (error(); as e) {
          <div class="alert" role="alert"><app-icon name="alert" /><span>{{ e === 'notFound' ? t().track.notFound : t().track.error }}</span></div>
        }

        @if (request(); as r) {
          <article class="card result" id="resultat" aria-live="polite">
            <div class="result-head">
              <div>
                <small class="muted">{{ t().track.code }}</small>
                <strong class="code ltr">{{ r.trackingCode }}</strong>
              </div>
              <span class="status" [attr.data-status]="r.status">
                <app-icon [name]="icons[r.status]" />{{ t().track.statuses[r.status] }}
              </span>
            </div>

            <dl class="facts">
              <div><dt>{{ t().track.created }}</dt><dd>{{ date(r.createdAt) }}</dd></div>
              @if (r.machineCategory) {
                <div><dt>{{ t().track.machine }}</dt><dd>{{ machineName(r.machineCategory) }} {{ r.machineBrand }} {{ r.machineModel }}</dd></div>
              }
              @if (nextVisit(); as nv) {
                <div class="hl"><dt>{{ t().track.scheduled }}</dt><dd>{{ date(nv.at, true) }}@if (nv.label) { <small class="vlabel">{{ nv.label }}</small> }</dd></div>
              }
            </dl>

            <!-- Progress line -->
            @if (r.status !== 'cancelled') {
              <ol class="flow">
                @for (s of flow; track s; let i = $index) {
                  <li [class.done]="i < flowIndex()" [class.now]="i === flowIndex()">
                    <span class="node"><app-icon [name]="icons[stepDetail(s)]" /></span>
                    <span class="lbl">{{ t().track.statuses[stepDetail(s)] }}</span>
                  </li>
                }
              </ol>
            }

            @if (r.review?.allowed && !reviewDone()) {
              <!-- Review: only for a finished job, once -->
              <form class="review" id="avis" (submit)="$event.preventDefault(); sendReview()" novalidate>
                <div class="rv-head">
                  <span class="icon-tile"><app-icon name="star" /></span>
                  <div>
                    <h2 class="h3">{{ t().track.review.title }}</h2>
                    <p class="muted">{{ t().track.review.lead }}</p>
                  </div>
                </div>

                <fieldset class="pick" [class.bad]="reviewError() === 'rating'" (mouseleave)="hoverStar.set(0)">
                  <legend>{{ t().track.review.rating }}</legend>
                  <div class="pick-row">
                    <div class="stars-input" dir="ltr">
                      @for (n of [1, 2, 3, 4, 5]; track n) {
                        <label [class.on]="n <= (hoverStar() || rating())" (mouseenter)="hoverStar.set(n)">
                          <input type="radio" name="rating" [value]="n" [checked]="rating() === n" (change)="setRating(n)"
                            [attr.aria-label]="n + ' / 5 — ' + t().track.review.ratings[n - 1]" />
                          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.85 6.05 6.6.8-4.87 4.56 1.27 6.54L12 17.3l-5.85 3.25 1.27-6.54L2.55 9.45l6.6-.8z" /></svg>
                        </label>
                      }
                    </div>
                    @let shownStar = hoverStar() || rating();
                    <span class="pick-label" aria-hidden="true">{{ shownStar ? t().track.review.ratings[shownStar - 1] : '' }}</span>
                  </div>
                  @if (reviewError() === 'rating') { <p class="field-error">{{ t().track.review.errorRating }}</p> }
                </fieldset>

                <div class="field">
                  <label for="rv-comment">{{ t().track.review.comment }} <span class="muted">({{ t().common.optional }})</span></label>
                  <textarea id="rv-comment" class="input" rows="4" maxlength="800" [placeholder]="t().track.review.commentPh"
                    [value]="comment()" (input)="comment.set(val($event))"></textarea>
                </div>
                <div class="field">
                  <label for="rv-name">{{ t().track.review.name }}</label>
                  <input id="rv-name" class="input" maxlength="60" autocomplete="organization" [placeholder]="t().track.review.namePh"
                    [value]="reviewName()" (input)="onName($event)"
                    [attr.aria-invalid]="reviewError() === 'name'" aria-describedby="rv-name-hint" />
                  <small id="rv-name-hint" class="muted">{{ t().track.review.nameHint }}</small>
                  @if (reviewError() === 'name') { <p class="field-error">{{ t().track.review.errorName }}</p> }
                </div>

                @if (reviewError() === 'server') {
                  <div class="alert" role="alert"><app-icon name="alert" /><span>{{ t().track.review.error }}</span></div>
                }
                <div class="rv-send">
                  <button class="btn btn--primary" type="submit" [disabled]="sendingReview()">
                    <app-icon [name]="sendingReview() ? 'loader' : 'star'" [class.spin]="sendingReview()" />
                    {{ sendingReview() ? t().track.review.sending : t().track.review.send }}
                  </button>
                  <small class="muted">{{ t().track.review.publishNote }}</small>
                </div>
              </form>
            } @else if (reviewDone() || r.review?.sent) {
              <div class="review thanks" id="avis" role="status">
                <span class="icon-tile ok"><app-icon name="circle-check" /></span>
                <div>
                  <strong>{{ reviewDone() ? t().track.review.thanksTitle : t().track.review.already }}</strong>
                  @if (reviewDone()) { <p class="muted">{{ t().track.review.thanksText }}</p> }
                </div>
              </div>
            }

            @if (visitList().length > 1 || (visitList().length === 1 && !nextVisit())) {
              <h2 class="h3">{{ t().track.visits }}</h2>
              <ul class="visits">
                @for (v of visitList(); track $index) {
                  <li [class.past]="v.past">
                    <app-icon [name]="v.past ? 'circle-check' : 'calendar-clock'" />
                    <span class="vwhen">{{ date(v.at, true) }}</span>
                    @if (v.label) { <span class="muted">{{ v.label }}</span> }
                    <span class="vtag">{{ v.past ? t().track.visitDone : t().track.visitPlanned }}</span>
                  </li>
                }
              </ul>
            }

            <h2 class="h3">{{ t().track.history }}</h2>
            <ul class="history">
              @for (h of historyDesc(); track $index) {
                <li>
                  <span class="hdot" [attr.data-status]="h.status"></span><strong>{{ t().track.statuses[h.status] }}</strong><span class="muted">{{ date(h.at, true) }}</span>
                  @if (h.note) { <p class="hnote" dir="auto">{{ h.note }}</p> }
                </li>
              }
            </ul>
          </article>
        }

        <p class="help muted">
          <app-icon name="message" />
          <a [routerLink]="i18n.link('demande')">{{ t().nav.cta }}</a>
        </p>
      </div>
    </section>
  `,
  styles: `
    .intro { max-width: 640px; }
    .narrow { max-width: 820px; display: grid; gap: 20px; }
    .search { display: grid; grid-template-columns: 1fr 1.2fr auto; gap: 14px; align-items: end; padding: 24px; }
    .mono, .code { font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace; letter-spacing: .06em; }
    .result { scroll-margin-top: 96px; padding: clamp(22px, 4vw, 36px); display: grid; gap: 24px; animation: up .5s var(--ease); }
    @keyframes up { from { opacity: 0; transform: translateY(16px); } }
    .result-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
    .code { display: block; font-size: 1.7rem; }
    .status { --c: var(--electric); display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 999px; font-weight: 700;
      color: var(--c); background: color-mix(in srgb, var(--c) 14%, transparent); border: 1px solid color-mix(in srgb, var(--c) 35%, transparent); }
    [data-status='done'] { --c: var(--success); }
    [data-status='scheduled'], [data-status='in_progress'] { --c: var(--accent); }
    [data-status='waiting_parts'] { --c: var(--warning); }
    [data-status='cancelled'] { --c: var(--danger); }
    .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin: 0; }
    .facts div { padding: 14px 16px; border-radius: 12px; background: var(--surface-2); }
    .facts .hl { background: var(--accent-soft); }
    .vlabel { display: block; margin-top: 2px; color: var(--text-2); font-weight: 500; font-size: .9rem; }
    .visits { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .visits li { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 10px 14px; border-radius: 12px; background: var(--surface-2); --icon-size: 18px; }
    .visits app-icon { color: var(--accent); }
    .visits .past app-icon { color: var(--success); }
    .vwhen { font-weight: 600; }
    .vtag { margin-inline-start: auto; padding: 2px 10px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); font-size: .8rem; font-weight: 700; }
    .visits .past .vtag { background: color-mix(in srgb, var(--success) 14%, transparent); color: var(--success); }
    dt { color: var(--muted); font-size: .85rem; }
    dd { margin: 2px 0 0; font-weight: 650; }
    .flow { display: grid; grid-template-columns: repeat(3, 1fr); margin: 0; padding: 0; list-style: none; }
    .flow li { position: relative; display: grid; justify-items: center; gap: 8px; text-align: center; color: var(--muted); font-size: .88rem; font-weight: 600; }
    .flow li::before { content: ''; position: absolute; top: 22px; inset-inline: -50% 50%; height: 3px; background: var(--border-strong); z-index: 0; }
    .flow li:first-child::before { display: none; }
    .flow li.done::before, .flow li.now::before { background: var(--accent); }
    .node { position: relative; z-index: 1; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 50%;
      background: var(--surface-2); border: 2px solid var(--border-strong); --icon-size: 20px; }
    .done .node { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
    .now .node { border-color: var(--accent); color: var(--accent); box-shadow: 0 0 0 6px var(--accent-soft); animation: glow 1.6s ease-in-out infinite; }
    .now { color: var(--text); }
    @keyframes glow { 50% { box-shadow: 0 0 0 10px var(--accent-soft); } }
    .history { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
    .history li { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    /* Message written for the customer at that step */
    .hnote { flex-basis: 100%; margin: 0; margin-inline-start: 22px; padding: 10px 14px; border-radius: var(--radius-sm); background: var(--surface-2);
      border-inline-start: 3px solid var(--accent); white-space: pre-line; line-height: 1.55; }
    .hdot { --c: var(--electric); width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
    .help { display: flex; gap: 8px; align-items: center; justify-content: center; }
    .help a { color: var(--accent); font-weight: 600; }
    /* Review */
    .review { display: grid; gap: 18px; padding: clamp(18px, 3vw, 26px); border-radius: var(--radius-lg);
      border: 1px solid color-mix(in srgb, var(--accent) 45%, var(--border)); background: color-mix(in srgb, var(--accent) 6%, var(--surface));
      scroll-margin-top: 96px; animation: up .5s var(--ease); }
    .rv-head { display: flex; gap: 14px; align-items: flex-start; }
    .rv-head p { margin: 4px 0 0; }
    .rv-head .icon-tile { flex: none; }
    .pick { margin: 0; padding: 0; border: 0; display: grid; gap: 8px; min-width: 0; }
    .pick legend { padding: 0; margin-bottom: 8px; font-weight: 600; }
    .pick-row { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
    .stars-input { display: inline-flex; gap: 4px; }
    .stars-input label { position: relative; display: grid; cursor: pointer; padding: 2px; border-radius: 8px; }
    .stars-input input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; margin: 0; cursor: pointer; }
    .stars-input svg { width: 38px; height: 38px; transition: transform .15s var(--ease); }
    .stars-input path { fill: var(--surface-2); stroke: var(--border-strong); stroke-width: 1.2; transition: fill .15s, stroke .15s; }
    .stars-input label.on path { fill: #f5a524; stroke: #e08e0b; }
    .stars-input label:hover svg { transform: scale(1.12); }
    .stars-input label:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
    .pick-label { min-height: 1.4em; font-weight: 700; color: var(--accent); }
    .pick.bad .stars-input path { stroke: var(--danger); }
    textarea.input { resize: vertical; min-height: 110px; }
    .field small { display: block; margin-top: 6px; }
    .rv-send { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
    .thanks { display: flex; align-items: center; gap: 14px; border-color: color-mix(in srgb, var(--success) 45%, var(--border));
      background: color-mix(in srgb, var(--success) 8%, var(--surface)); }
    .thanks p { margin: 4px 0 0; }
    .icon-tile.ok { flex: none; background: color-mix(in srgb, var(--success) 16%, transparent); color: var(--success); }
    @media (prefers-reduced-motion: reduce) { .stars-input svg { transition: none; } }
    @media (max-width: 760px) { .search { grid-template-columns: 1fr; } .flow .lbl { font-size: .75rem; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrackPage {
  /** From links: /suivi?code=CNC-XXXXXX (the e-mail link). Older links may also carry &contact=... */
  readonly code = input<string>();
  readonly contact = input<string>();
  /**
   * From the success screen of the request form: the contact is passed in the navigation state,
   * not in the URL, so the customer's e-mail never lands in the address bar, history or logs.
   */
  private readonly stateContact = (inject(Router).currentNavigation()?.extras.state?.['contact'] as string | undefined) ?? '';

  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  private readonly api = inject(Api);
  protected readonly icons = ICONS;
  protected readonly flow = FLOW;

  protected readonly codeValue = signal('');
  protected readonly contactValue = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal<'notFound' | 'server' | null>(null);
  protected readonly request = signal<PublicRequest | null>(null);
  /** The contact that found the request (the review is checked with it again) */
  private searchedContact = '';
  /** Tracking code the review form belongs to */
  private reviewFor = '';

  // Review form
  protected readonly rating = signal(0);
  protected readonly hoverStar = signal(0);
  protected readonly comment = signal('');
  protected readonly reviewName = signal('');
  protected readonly sendingReview = signal(false);
  protected readonly reviewError = signal<'rating' | 'name' | 'server' | null>(null);
  protected readonly reviewDone = signal(false);
  private readonly doc = inject(DOCUMENT);
  private readonly tracker = inject(Analytics);

  protected readonly flowIndex = computed(() => {
    const s = this.request()?.status;
    if (s === 'scheduled' || s === 'waiting_parts') return FLOW.indexOf('in_progress');
    return s ? FLOW.indexOf(s) : -1;
  });
  /** What a step of the progress line shows: the middle one says what is going on now (visit planned, waiting for parts) */
  protected stepDetail(step: RequestStatus): RequestStatus {
    const s = this.request()?.status;
    return step === 'in_progress' && (s === 'scheduled' || s === 'waiting_parts') ? s : step;
  }
  protected readonly historyDesc = computed(() => [...(this.request()?.history ?? [])].reverse());
  /** Visits on site; a visit counts as past 3 h after its time. A cancelled request keeps only the past ones. */
  protected readonly visitList = computed(() => {
    const r = this.request();
    if (!r) return [];
    const limit = Date.now() - 3 * 3600e3;
    const list = (r.visits ?? []).map((v) => ({ ...v, past: new Date(v.at).getTime() < limit }));
    // A closed request shows only the visits that took place
    return r.status === 'cancelled' || r.status === 'done' ? list.filter((v) => v.past) : list;
  });
  /** The next visit, while the request is still open */
  protected readonly nextVisit = computed(() => {
    const s = this.request()?.status;
    return s === 'done' || s === 'cancelled' ? null : (this.visitList().find((v) => !v.past) ?? null);
  });

  constructor() {
    // Search automatically when opened from the confirmation e-mail / success screen link
    effect(() => {
      const code = this.code();
      const contact = this.contact() || this.stateContact;
      untracked(() => {
        if (code) this.codeValue.set(code.toUpperCase());
        if (contact) this.contactValue.set(contact);
        if (code && contact && typeof window !== 'undefined') this.search();
      });
    });
  }

  protected search(): void {
    const code = this.codeValue().trim();
    const contact = this.contactValue().trim();
    if (!code || !contact) return;
    this.loading.set(true);
    this.error.set(null);
    this.api.track(code, contact).subscribe({
      next: (r) => {
        this.request.set(r);
        // A new search starts a fresh review form (nothing typed for another request stays there)
        if (r.trackingCode !== this.reviewFor) {
          this.reviewFor = r.trackingCode;
          this.rating.set(0);
          this.comment.set('');
          this.reviewName.set('');
          this.reviewError.set(null);
          this.reviewDone.set(false);
        }
        this.searchedContact = contact;
        this.loading.set(false);
        this.tracker.event('track');
        // Bring the result into view once it is drawn; from the "leave a review" e-mail button (#avis),
        // go straight to the review form
        const target = r.review?.allowed && this.doc.defaultView?.location.hash === '#avis' ? 'avis' : 'resultat';
        const smooth = !this.doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
        setTimeout(() => this.doc.getElementById(target)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' }), 120);
      },
      error: (e: HttpErrorResponse) => {
        this.request.set(null);
        this.loading.set(false);
        this.error.set(e.status === 404 ? 'notFound' : 'server');
      },
    });
  }

  protected setRating(n: number): void {
    this.rating.set(n);
    if (this.reviewError() === 'rating') this.reviewError.set(null);
  }

  protected onName(e: Event): void {
    this.reviewName.set(this.val(e));
    if (this.reviewError() === 'name') this.reviewError.set(null);
  }

  protected sendReview(): void {
    const r = this.request();
    if (!r || this.sendingReview()) return;
    if (!this.rating()) {
      this.reviewError.set('rating');
      return;
    }
    if (this.reviewName().trim().length < 2) {
      this.reviewError.set('name');
      this.doc.getElementById('rv-name')?.focus();
      return;
    }
    this.reviewError.set(null);
    this.sendingReview.set(true);
    this.api
      .sendReview({
        code: r.trackingCode,
        contact: this.searchedContact,
        rating: this.rating(),
        comment: this.comment().trim(),
        name: this.reviewName().trim(),
        language: this.i18n.lang(),
      })
      .subscribe({
        next: () => {
          this.sendingReview.set(false);
          this.reviewDone.set(true);
          this.tracker.event('review_sent');
        },
        error: (e: HttpErrorResponse) => {
          this.sendingReview.set(false);
          // Already reviewed (another tab, another device): show it as sent
          if (e.status === 409) this.request.set({ ...r, review: { allowed: false, sent: true, rating: null } });
          else this.reviewError.set('server');
        },
      });
  }

  protected machineName(key: string): string {
    return this.t().machines[key as keyof Dict['machines']]?.name ?? key;
  }

  protected date(iso: string, time = false): string {
    return new Date(iso).toLocaleString(this.i18n.locale(), {
      dateStyle: 'long',
      ...(time ? { timeStyle: 'short', hourCycle: 'h23' } : {}),
      timeZone: 'Africa/Tunis',
    });
  }

  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
