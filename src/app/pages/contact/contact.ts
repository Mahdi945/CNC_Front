import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../../core/i18n/i18n.service';
import { SITE } from '../../core/site';
import { Icon } from '../../shared/icon';
import { Reveal } from '../../shared/reveal';
import { ContactSection } from '../../shared/contact-section';
import { CtaBanner } from '../../shared/cta-banner';

/** Contact page: quick actions (call / WhatsApp), all contact details with the map, then the online request. */
@Component({
  selector: 'app-contact-page',
  imports: [Icon, Reveal, ContactSection, CtaBanner],
  template: `
    <header class="page-hero bg-grid">
      <div class="container" appReveal revealFrom="start">
        <p class="eyebrow">{{ t().nav.contact }}</p>
        <h1 class="h1">{{ t().contact.title }}</h1>
        <p class="lead intro">{{ t().contact.pageLead }}</p>
        <div class="actions">
          <a class="btn btn--primary btn--lg" [href]="'tel:' + site.phone"><app-icon name="phone" />{{ t().common.call }}</a>
          <a class="btn btn--whatsapp btn--lg" [href]="'https://wa.me/' + site.whatsapp" target="_blank" rel="noopener">
            <app-icon name="whatsapp" />{{ t().cta.whatsapp }}
          </a>
        </div>
        <p class="quick"><app-icon name="clock" />{{ t().contact.quick }}</p>
      </div>
    </header>

    <app-contact-section [heading]="false" />

    <app-cta-banner />
  `,
  styles: `
    .intro { max-width: 640px; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
    .quick { display: inline-flex; align-items: center; gap: 8px; margin: 18px 0 0; color: var(--text-2); font-size: .92rem; --icon-size: 18px; }
    .quick app-icon { color: var(--accent); }
    @media (max-width: 520px) { .actions .btn { flex: 1 1 100%; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactPage {
  protected readonly t = inject(I18n).t;
  protected readonly site = SITE;
}
