import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { I18n } from '../core/i18n/i18n.service';
import { SITE, openNow } from '../core/site';

/**
 * Opening hours: "Lundi – samedi 08:00 – 20:00", "Dimanche : fermé", and whether it is open right now.
 * "Open now" is only worked out in the visitor's browser (a pre-rendered page would show the time it was built).
 */
@Component({
  selector: 'app-hours',
  template: `
    <span class="main">{{ t().hours.days }} <strong class="ltr time">{{ site.hours.opens }} – {{ site.hours.closes }}</strong></span>
    <span class="sub">
      @if (open() !== null) {
        <span class="now" [class.on]="open()"><i aria-hidden="true"></i>{{ open() ? t().hours.open : t().hours.closed }}</span>
      }
      <span class="muted">{{ t().hours.sunday }}</span>
    </span>
  `,
  styles: `
    :host { display: grid; gap: 4px; }
    .main { font-weight: 650; }
    .time { font-weight: 700; white-space: nowrap; }
    .sub { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; font-size: .85rem; }
    .now { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; color: var(--muted); }
    .now i { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
    .now.on { color: var(--success); }
    .now.on i { box-shadow: 0 0 0 0 color-mix(in srgb, var(--success) 60%, transparent); animation: beat 2s ease-out infinite; }
    @keyframes beat { 70% { box-shadow: 0 0 0 7px transparent; } 100% { box-shadow: 0 0 0 0 transparent; } }
    /* <app-hours class="compact" /> in the footer */
    :host(.compact) .main { font-weight: 500; }
    @media (prefers-reduced-motion: reduce) { .now.on i { animation: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Hours {
  protected readonly t = inject(I18n).t;
  protected readonly site = SITE;
  /** null until the browser has worked it out */
  protected readonly open = signal<boolean | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);
    // After the first render, so the page matches the pre-rendered HTML while it hydrates
    afterNextRender(() => {
      this.open.set(openNow());
      const timer = setInterval(() => this.open.set(openNow()), 60_000);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }
}
