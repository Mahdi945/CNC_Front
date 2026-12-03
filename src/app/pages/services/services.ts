import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n/i18n.service';
import { MACHINES, SERVICES, photo, src, srcset } from '../../core/content';
import { Icon } from '../../shared/icon';
import { Reveal } from '../../shared/reveal';
import { Spotlight } from '../../shared/spotlight';
import { CtaBanner } from '../../shared/cta-banner';
import { ControllerStrip } from '../../shared/controller-strip';

@Component({
  selector: 'app-services-page',
  imports: [RouterLink, Icon, Reveal, Spotlight, CtaBanner, ControllerStrip],
  template: `
    <header class="page-hero bg-grid">
      <div class="container hero-enter">
        <p class="eyebrow">{{ t().servicesSection.eyebrow }}</p>
        <h1 class="h1">{{ t().servicesSection.title }}</h1>
        <p class="lead intro">{{ t().servicesSection.lead }}</p>
        <nav class="jump" aria-label="Services">
          @for (s of services; track s.key) {
            <a class="chip" [routerLink]="[]" [fragment]="s.key"><app-icon [name]="s.icon" />{{ t().services[s.key].title }}</a>
          }
        </nav>
      </div>
    </header>

    <div class="container list">
      @for (s of services; track s.key; let i = $index) {
        <article class="row" [class.reverse]="i % 2 === 1" [id]="s.key">
          <figure class="media" appReveal [revealFrom]="i % 2 === 0 ? 'start' : 'end'">
            @let p = photo(s.image);
            <img [src]="src(p, 960)" [srcset]="srcset(p)" sizes="(max-width: 900px) 100vw, 560px"
              [alt]="t().gallery.captions[p.name]" loading="lazy" decoding="async" />
            <span class="num ltr">0{{ i + 1 }}</span>
            @if (p.credit; as c) {
              <figcaption class="credit"><a [href]="c.url" target="_blank" rel="noopener">{{ t().gallery.illustration }} · {{ c.author }} · {{ c.license }}</a></figcaption>
            }
          </figure>
          <div class="body" appReveal="1" [revealFrom]="i % 2 === 0 ? 'end' : 'start'">
            <span class="icon-tile"><app-icon [name]="s.icon" /></span>
            <h2 class="h2">{{ t().services[s.key].title }}</h2>
            <p class="lead">{{ t().services[s.key].short }}</p>
            <ul class="points">
              @for (pt of t().services[s.key].points; track pt) {
                <li><app-icon name="check" />{{ pt }}</li>
              }
            </ul>
            <a class="btn btn--primary" [routerLink]="i18n.link('demande')" [queryParams]="{ type: s.requestType }">
              {{ t().servicesSection.ask }} <app-icon name="arrow-right" class="flip-rtl" />
            </a>
          </div>
        </article>
      }
    </div>

    <app-controller-strip />

    <section class="section">
      <div class="container">
        <div class="section-head section-head--center" appReveal revealFrom="blur">
          <p class="eyebrow">{{ t().machinesSection.eyebrow }}</p>
          <h2 class="h2">{{ t().machinesSection.title }}</h2>
        </div>
        <div class="machines">
          @for (m of machines; track m.key; let i = $index) {
            <a class="card card--hover m" appSpotlight [appReveal]="i % 4" revealFrom="zoom" [routerLink]="i18n.link('demande')" [queryParams]="{ machine: m.key }">
              <app-icon [name]="m.icon" [stroke]="1.5" />
              <span>{{ t().machines[m.key].name }}</span>
            </a>
          }
        </div>
      </div>
    </section>

    <app-cta-banner />
  `,
  styles: `
    .intro { max-width: 680px; }
    .jump { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 32px; }
    .jump .chip { transition: border-color .2s, color .2s; }
    .jump .chip:hover { border-color: var(--accent); color: var(--text); }
    .list { display: grid; gap: clamp(48px, 7vw, 88px); padding-block: clamp(56px, 7vw, 96px); }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(32px, 6vw, 80px); align-items: center; scroll-margin-top: calc(var(--header-h) + 24px); }
    .row.reverse .media { order: 2; }
    .media { position: relative; margin: 0; }
    .media img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 28px; border: 1px solid var(--border); }
    .num { position: absolute; top: -22px; inset-inline-start: -14px; font-family: var(--font-display); font-weight: 700; font-size: 4.2rem;
      line-height: 1; color: transparent; -webkit-text-stroke: 1.5px var(--accent); opacity: .9; }
    .credit { position: absolute; inset: auto 14px 12px auto; max-width: calc(100% - 28px); padding: 4px 10px; border-radius: 99px;
      background: rgb(3 7 14 / .6); color: rgb(255 255 255 / .85); font-size: .75rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    [dir='rtl'] .credit { inset: auto auto 12px 14px; }
    .credit a:hover { text-decoration: underline; }
    .body { display: grid; gap: 18px; justify-items: start; }
    .body .lead { margin: 0; }
    .points { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
    .points li { display: flex; gap: 10px; align-items: center; color: var(--text-2); }
    .points app-icon { color: var(--accent); --icon-size: 18px; }
    .machines { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; }
    .m { display: grid; justify-items: center; gap: 12px; padding: 28px 16px; text-align: center; font-weight: 650; border-radius: var(--radius); overflow: hidden; }
    .m app-icon { --icon-size: 38px; color: var(--electric); transition: transform .4s var(--ease), color .3s; }
    .m:hover app-icon { transform: scale(1.12) rotate(-6deg); color: var(--accent); }
    @media (max-width: 900px) { .row { grid-template-columns: 1fr; } .row.reverse .media { order: 0; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServicesPage {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly services = SERVICES;
  protected readonly machines = MACHINES;
  protected readonly photo = photo;
  protected readonly src = src;
  protected readonly srcset = srcset;
}
