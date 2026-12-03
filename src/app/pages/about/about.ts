import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../../core/i18n/i18n.service';
import { SITE } from '../../core/site';
import { PORTRAIT, src, srcset } from '../../core/content';
import { Icon } from '../../shared/icon';
import { Reveal } from '../../shared/reveal';
import { Spotlight } from '../../shared/spotlight';
import { CtaBanner } from '../../shared/cta-banner';

@Component({
  selector: 'app-about-page',
  imports: [Icon, Reveal, Spotlight, CtaBanner],
  template: `
    <header class="page-hero bg-grid">
      <div class="container hero hero-enter">
        <div class="hero-enter">
          <p class="eyebrow">{{ t().about.eyebrow }}</p>
          <h1 class="h1">{{ t().about.title }}</h1>
          <p class="lead">{{ t().about.teaser }}</p>
        </div>
        <figure class="portrait">
          <img [src]="src(portrait, 800)" [srcset]="srcset(portrait)" sizes="(max-width: 900px) 90vw, 440px"
            [alt]="t().about.portraitCaption" width="800" height="1000" fetchpriority="high" />
          <figcaption><strong>{{ site.owner }}</strong><span>{{ t().home.signature }}</span></figcaption>
        </figure>
      </div>
    </header>

    <section class="section">
      <div class="container story">
        <h2 class="h2" appReveal revealFrom="start">{{ t().about.pageTitle }}</h2>
        <div class="paras">
          @for (p of t().about.story; track $index; let i = $index) {
            <p [appReveal]="i" revealFrom="end" [class.first]="i === 0">{{ p }}</p>
          }
        </div>
      </div>
    </section>

    <section class="section career-section">
      <div class="container">
        <div class="section-head" appReveal revealFrom="blur">
          <p class="eyebrow">{{ t().about.careerEyebrow }}</p>
          <h2 class="h2">{{ t().about.careerTitle }}</h2>
        </div>
        <ol class="career">
          @for (c of t().about.career; track c.title; let i = $index) {
            <li class="card step" [appReveal]="i" revealFrom="zoom">
              <span class="icon-tile"><app-icon [name]="careerIcons[i]" /></span>
              <h3 class="h3">{{ c.title }}</h3>
              <p class="muted">{{ c.text }}</p>
            </li>
          }
        </ol>
      </div>
    </section>

    <section class="section section--alt">
      <div class="container">
        <div class="section-head" appReveal revealFrom="blur">
          <p class="eyebrow">{{ t().about.commitmentTitle }}</p>
          <h2 class="h2">{{ t().about.valuesTitle }}</h2>
          <p class="lead">{{ t().about.commitment }}</p>
        </div>
        <div class="values">
          @for (v of t().about.values; track v.title; let i = $index) {
            <div class="card card--hover value" appSpotlight [appReveal]="i" revealFrom="zoom">
              <span class="icon-tile"><app-icon [name]="icons[i]" /></span>
              <h3 class="h3">{{ v.title }}</h3>
              <p class="muted">{{ v.text }}</p>
            </div>
          }
        </div>
        <div class="card zone" appReveal revealFrom="start">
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
  `,
  styles: `
    .hero { display: grid; grid-template-columns: 1.2fr 1fr; gap: clamp(32px, 6vw, 80px); align-items: center; }
    .portrait { margin: 0; position: relative; max-width: 440px; justify-self: center; width: 100%; }
    .portrait img { width: 100%; height: auto; aspect-ratio: 4 / 5; object-fit: cover; border-radius: 28px; border: 1px solid var(--border); box-shadow: var(--shadow); }
    .portrait figcaption { position: absolute; inset: auto 16px 16px; display: grid; gap: 2px; padding: 12px 16px; border-radius: 14px;
      background: var(--glass); backdrop-filter: blur(10px); border: 1px solid var(--border); font-size: .85rem; color: var(--text-2); }
    .portrait figcaption strong { font-family: var(--font-display); font-size: 1.1rem; color: var(--text); }
    .story { display: grid; grid-template-columns: .8fr 1.2fr; gap: 48px; }
    .paras { display: grid; gap: 18px; color: var(--text-2); font-size: 1.06rem; }
    .paras .first { font-size: 1.25rem; color: var(--text); font-weight: 550; }
    .values { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .career-section { padding-top: 0; }
    .career { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 0; padding: 0; list-style: none; counter-reset: c; }
    .career .step { position: relative; display: grid; gap: 12px; align-content: start; padding: 26px; overflow: hidden; }
    .career .step::after { counter-increment: c; content: '0' counter(c); position: absolute; top: 18px; inset-inline-end: 22px;
      font-family: var(--font-display); font-size: 2.4rem; font-weight: 800; color: var(--border-strong); opacity: .7; }
    @media (max-width: 900px) { .career { grid-template-columns: 1fr; } }
    .value { display: grid; gap: 12px; align-content: start; padding: 26px; overflow: hidden; }
    .zone { display: flex; gap: 20px; align-items: center; margin-top: 24px; padding: 26px; }
    .zone > div { flex: 1; display: grid; gap: 6px; }
    .zone .icon-tile { flex: none; }
    @media (max-width: 1000px) { .values { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 900px) { .hero, .story { grid-template-columns: 1fr; } .zone { flex-direction: column; align-items: flex-start; } }
    @media (max-width: 560px) { .values { grid-template-columns: 1fr; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutPage {
  protected readonly t = inject(I18n).t;
  protected readonly site = SITE;
  protected readonly portrait = PORTRAIT;
  protected readonly icons = ['scan', 'user', 'shield', 'graduation'] as const;
  protected readonly careerIcons = ['building', 'factory', 'medical'] as const;
  protected readonly src = src;
  protected readonly srcset = srcset;
}
