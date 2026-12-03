import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../../core/i18n/i18n.service';
import { Icon } from '../../shared/icon';
import { Reveal } from '../../shared/reveal';
import { ContactSection } from '../../shared/contact-section';
import { CtaBanner } from '../../shared/cta-banner';

/** Contact page: every way to reach Mongi Bey (each shown once), the map, then the online request. */
@Component({
  selector: 'app-contact-page',
  imports: [Icon, Reveal, ContactSection, CtaBanner],
  template: `
    <header class="page-hero bg-grid">
      <div class="container" appReveal revealFrom="start">
        <p class="eyebrow">{{ t().nav.contact }}</p>
        <h1 class="h1">{{ t().contact.title }}</h1>
        <p class="lead intro">{{ t().contact.pageLead }}</p>
        <p class="quick"><app-icon name="clock" />{{ t().contact.quick }}</p>
      </div>
    </header>

    <app-contact-section [heading]="false" />

    <app-cta-banner [contactButtons]="false" />
  `,
  styles: `
    .intro { max-width: 640px; }
    .quick { display: inline-flex; align-items: center; gap: 8px; margin: 24px 0 0; color: var(--text-2); font-size: .92rem; --icon-size: 18px; }
    .quick app-icon { color: var(--accent); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactPage {
  protected readonly t = inject(I18n).t;
}
