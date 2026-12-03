import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../core/i18n/i18n.service';
import { SITE } from '../core/site';
import { Icon } from './icon';
import { Reveal } from './reveal';

/** "A machine down right now?" banner with the main actions. */
@Component({
  selector: 'app-cta-banner',
  imports: [RouterLink, Icon, Reveal],
  template: `
    <section class="container" appReveal revealFrom="zoom">
      <div class="banner bg-grid">
        <div class="sparks" aria-hidden="true">
          @for (s of sparks; track $index) {
            <i [style.--x]="s.x" [style.--d]="s.d" [style.--t]="s.t"></i>
          }
        </div>
        <div class="text">
          <h2 class="h2">{{ t().cta.title }}</h2>
          <p class="lead">{{ t().cta.text }}</p>
        </div>
        <div class="actions">
          <a [routerLink]="i18n.link('demande')" class="btn btn--primary btn--lg"><app-icon name="wrench" />{{ t().cta.primary }}</a>
          @if (contactButtons()) {
            <a [href]="'tel:' + site.phone" class="btn btn--lg"><app-icon name="phone" /><span class="ltr">{{ site.phoneDisplay }}</span></a>
            <a [href]="'https://wa.me/' + site.whatsapp" target="_blank" rel="noopener" class="btn btn--whatsapp btn--lg"><app-icon name="whatsapp" />{{ t().cta.whatsapp }}</a>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; padding-block: clamp(56px, 8vw, 96px); }
    .banner { position: relative; overflow: hidden; display: grid; grid-template-columns: 1.1fr 1fr; gap: 32px; align-items: center;
      padding: clamp(32px, 5vw, 64px); border-radius: 32px; border: 1px solid var(--border-strong);
      background-color: var(--surface); box-shadow: var(--shadow); }
    .banner::before { content: ''; position: absolute; inset: -40% -10% auto auto; width: 520px; height: 520px; border-radius: 50%;
      background: radial-gradient(circle, var(--glow), transparent 65%); }
    .sparks { position: absolute; inset: 0; pointer-events: none; }
    .text, .actions { position: relative; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; justify-content: flex-end; }
    .sparks i { position: absolute; bottom: -10px; left: var(--x); width: 3px; height: 3px; border-radius: 50%; background: var(--accent);
      box-shadow: 0 0 8px 2px var(--accent); animation: rise var(--d) linear var(--t) infinite; opacity: 0; }
    @keyframes rise { 0% { transform: translateY(0); opacity: 0; } 10% { opacity: 1; } 100% { transform: translateY(-340px) translateX(30px); opacity: 0; } }
    @media (max-width: 900px) { .banner { grid-template-columns: 1fr; } .actions { justify-content: flex-start; } }
    @media (max-width: 520px) { .actions .btn { width: 100%; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CtaBanner {
  /** Phone and WhatsApp buttons (left out where the page already shows them) */
  readonly contactButtons = input(true);
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly site = SITE;
  protected readonly sparks = Array.from({ length: 14 }, (_, i) => ({
    x: `${(i * 37) % 100}%`,
    d: `${4 + (i % 5)}s`,
    t: `${(i * 0.7) % 5}s`,
  }));
}
