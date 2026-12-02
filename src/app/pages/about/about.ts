import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../../core/i18n/i18n.service';
import { SITE } from '../../core/site';
import { photo, src, srcset } from '../../core/content';
import { Icon } from '../../shared/icon';
import { Reveal } from '../../shared/reveal';
import { Spotlight } from '../../shared/spotlight';
import { Counter } from '../../shared/counter';
import { CtaBanner } from '../../shared/cta-banner';
import { ContactSection } from '../../shared/contact-section';

@Component({
  selector: 'app-about-page',
  imports: [Icon, Reveal, Spotlight, Counter, CtaBanner, ContactSection],
  template: `
    <header class="page-hero bg-grid">
      <div class="container hero">
        <div>
          <p class="eyebrow">{{ t().about.eyebrow }}</p>
          <h1 class="h1">{{ t().about.title }}</h1>
          <p class="lead">{{ t().about.teaser }}</p>
        </div>
        <figure class="portrait" appReveal>
          <img [src]="src(workshop, 960)" [srcset]="srcset(workshop)" sizes="(max-width: 900px) 100vw, 480px"
            [alt]="t().gallery.captions[workshop.name]" fetchpriority="high" />
          <figcaption>{{ t().gallery.captions[workshop.name] }}</figcaption>
        </figure>
      </div>
    </header>

    <section class="section">
      <div class="container story">
        <h2 class="h2" appReveal>{{ t().about.pageTitle }}</h2>
        <div class="paras">
          @for (p of t().about.story; track $index; let i = $index) {
            <p [appReveal]="i" [class.first]="i === 0">{{ p }}</p>
          }
        </div>
      </div>
      <div class="container numbers">
        @for (s of t().stats; track s.label; let i = $index) {
          <div class="card n" [appReveal]="i">
            <strong><app-counter [to]="s.value" [suffix]="s.suffix" /></strong>
            <span class="muted">{{ s.label }}</span>
          </div>
        }
      </div>
    </section>

    <section class="section section--alt">
      <div class="container">
        <div class="section-head" appReveal>
          <p class="eyebrow">{{ t().about.commitmentTitle }}</p>
          <h2 class="h2">{{ t().about.valuesTitle }}</h2>
          <p class="lead">{{ t().about.commitment }}</p>
        </div>
        <div class="values">
          @for (v of t().about.values; track v.title; let i = $index) {
            <div class="card card--hover value" appSpotlight [appReveal]="i">
              <span class="icon-tile"><app-icon [name]="icons[i]" /></span>
              <h3 class="h3">{{ v.title }}</h3>
              <p class="muted">{{ v.text }}</p>
            </div>
          }
        </div>
        <div class="card zone" appReveal>
          <span class="icon-tile"><app-icon name="map-pin" /></span>
          <div>
            <h3 class="h3">{{ t().about.zoneTitle }}</h3>
            <p class="muted">{{ t().about.zoneText }}</p>
          </div>
          <a class="btn btn--primary" [href]="'tel:' + site.phone"><app-icon name="phone" /><span class="ltr">{{ site.phoneDisplay }}</span></a>
        </div>
      </div>
    </section>

    <app-cta-banner />
    <app-contact-section />
  `,
  styles: `
    .hero { display: grid; grid-template-columns: 1.2fr 1fr; gap: clamp(32px, 6vw, 80px); align-items: center; }
    .portrait { margin: 0; position: relative; }
    .portrait img { width: 100%; aspect-ratio: 4 / 4.4; object-fit: cover; border-radius: 28px; border: 1px solid var(--border); box-shadow: var(--shadow); }
    .portrait figcaption { position: absolute; inset: auto 16px 16px; padding: 10px 14px; border-radius: 12px; background: var(--glass);
      backdrop-filter: blur(10px); font-size: .88rem; font-weight: 600; }
    .story { display: grid; grid-template-columns: .8fr 1.2fr; gap: 48px; }
    .paras { display: grid; gap: 18px; color: var(--text-2); font-size: 1.06rem; }
    .paras .first { font-size: 1.25rem; color: var(--text); font-weight: 550; }
    .numbers { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-top: 64px; }
    .n { display: grid; gap: 6px; padding: 24px; }
    .n strong { font-family: var(--font-display); font-size: 2.6rem; color: var(--accent); line-height: 1; }
    .values { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .value { display: grid; gap: 12px; align-content: start; padding: 26px; overflow: hidden; }
    .zone { display: flex; gap: 20px; align-items: center; margin-top: 24px; padding: 26px; }
    .zone > div { flex: 1; display: grid; gap: 6px; }
    .zone .icon-tile { flex: none; }
    @media (max-width: 1000px) { .values, .numbers { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 900px) { .hero, .story { grid-template-columns: 1fr; } .zone { flex-direction: column; align-items: flex-start; } }
    @media (max-width: 560px) { .values, .numbers { grid-template-columns: 1fr; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutPage {
  protected readonly t = inject(I18n).t;
  protected readonly site = SITE;
  protected readonly workshop = photo('workshop-mongi-bey');
  protected readonly icons = ['scan', 'user', 'shield', 'graduation'] as const;
  protected readonly src = src;
  protected readonly srcset = srcset;
}
