import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n/i18n.service';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Icon],
  template: `
    <section class="page-hero bg-grid wrap">
      <div class="container center">
        <div class="screen" aria-hidden="true">
          <span class="alarm">ALM 404</span>
          <span class="blink">PAGE NOT FOUND</span>
        </div>
        <h1 class="h2">{{ t().notFound.title }}</h1>
        <p class="lead">{{ t().notFound.text }}</p>
        <div class="actions">
          <a [routerLink]="i18n.link()" class="btn btn--primary"><app-icon name="arrow-left" class="flip-rtl" />{{ t().common.backHome }}</a>
          <a [routerLink]="i18n.link('demande')" class="btn"><app-icon name="wrench" />{{ t().nav.cta }}</a>
        </div>
      </div>
    </section>
  `,
  styles: `
    .wrap { min-height: 80vh; display: grid; align-items: center; border: 0; }
    .center { display: grid; justify-items: center; text-align: center; gap: 8px; }
    .screen { display: grid; gap: 6px; padding: 22px 34px; margin-bottom: 24px; border-radius: 14px; background: #06120b; border: 6px solid #2a3442;
      font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace; color: #4ade80; box-shadow: inset 0 0 30px rgb(74 222 128 / .15), var(--shadow); direction: ltr; }
    .alarm { color: #f87171; font-size: 2.4rem; font-weight: 800; letter-spacing: .1em; }
    .blink { animation: blink 1s steps(2) infinite; }
    @keyframes blink { 50% { opacity: 0; } }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; margin-top: 24px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
}
