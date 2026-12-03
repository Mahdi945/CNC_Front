import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n/i18n.service';
import { Api, PublicRequest, RequestStatus } from '../../core/api.service';
import { Icon, IconName } from '../../shared/icon';
import type { Dict } from '../../core/i18n/fr';

const FLOW: RequestStatus[] = ['new', 'scheduled', 'in_progress', 'done'];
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
          <article class="card result" aria-live="polite">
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
              @if (r.status === 'scheduled' && r.scheduledAt) {
                <div class="hl"><dt>{{ t().track.scheduled }}</dt><dd>{{ date(r.scheduledAt, true) }}</dd></div>
              }
            </dl>

            <!-- Progress line -->
            @if (r.status !== 'cancelled') {
              <ol class="flow">
                @for (s of flow; track s; let i = $index) {
                  <li [class.done]="i < flowIndex()" [class.now]="i === flowIndex()">
                    <span class="node"><app-icon [name]="icons[s]" /></span>
                    <span class="lbl">{{ t().track.statuses[s] }}</span>
                  </li>
                }
              </ol>
            }

            <h2 class="h3">{{ t().track.history }}</h2>
            <ul class="history">
              @for (h of historyDesc(); track $index) {
                <li><span class="hdot" [attr.data-status]="h.status"></span><strong>{{ t().track.statuses[h.status] }}</strong><span class="muted">{{ date(h.at, true) }}</span></li>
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
    .result { padding: clamp(22px, 4vw, 36px); display: grid; gap: 24px; animation: up .5s var(--ease); }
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
    dt { color: var(--muted); font-size: .85rem; }
    dd { margin: 2px 0 0; font-weight: 650; }
    .flow { display: grid; grid-template-columns: repeat(4, 1fr); margin: 0; padding: 0; list-style: none; }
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
    .hdot { --c: var(--electric); width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
    .help { display: flex; gap: 8px; align-items: center; justify-content: center; }
    .help a { color: var(--accent); font-weight: 600; }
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

  protected readonly flowIndex = computed(() => {
    const s = this.request()?.status;
    if (s === 'waiting_parts') return FLOW.indexOf('in_progress');
    return s ? FLOW.indexOf(s) : -1;
  });
  protected readonly historyDesc = computed(() => [...(this.request()?.history ?? [])].reverse());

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
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.request.set(null);
        this.loading.set(false);
        this.error.set(e.status === 404 ? 'notFound' : 'server');
      },
    });
  }

  protected machineName(key: string): string {
    return this.t().machines[key as keyof Dict['machines']]?.name ?? key;
  }

  protected date(iso: string, time = false): string {
    return new Date(iso).toLocaleString(this.i18n.locale(), {
      dateStyle: 'long',
      ...(time ? { timeStyle: 'short' } : {}),
      timeZone: 'Africa/Tunis',
    });
  }

  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
