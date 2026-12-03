import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { I18n } from '../core/i18n/i18n.service';
import { SITE } from '../core/site';
import { Icon } from './icon';
import { Reveal } from './reveal';
import { Spotlight } from './spotlight';
import { Hours } from './hours';

/** Contact details + Google map that only loads on click (privacy and speed). */
@Component({
  selector: 'app-contact-section',
  imports: [Icon, Reveal, Spotlight, Hours],
  template: `
    <section class="section" id="contact">
      <div class="container grid">
        <div appReveal>
          @if (heading()) {
            <p class="eyebrow">{{ t().contact.eyebrow }}</p>
            <h2 class="h2">{{ t().contact.title }}</h2>
          }
          <div class="cards">
            <a class="card card--hover item" appSpotlight [href]="'tel:' + site.phone">
              <span class="icon-tile"><app-icon name="phone" /></span>
              <span><small>{{ t().contact.phone }}</small><strong class="ltr">{{ site.phoneDisplay }}</strong></span>
            </a>
            <a class="card card--hover item" appSpotlight [href]="'https://wa.me/' + site.whatsapp" target="_blank" rel="noopener">
              <span class="icon-tile wa"><app-icon name="whatsapp" /></span>
              <span><small>WhatsApp</small><strong class="ltr">{{ site.whatsappDisplay }}</strong></span>
            </a>
            <a class="card card--hover item wide" appSpotlight [href]="'mailto:' + site.email">
              <span class="icon-tile"><app-icon name="mail" /></span>
              <span><small>{{ t().contact.email }}</small><strong>{{ site.email }}</strong></span>
            </a>
            <a class="card card--hover item" appSpotlight [href]="site.social.linkedin" target="_blank" rel="noopener">
              <span class="icon-tile li"><app-icon name="linkedin" /></span>
              <span><small>LinkedIn</small><strong>{{ t().contact.linkedinValue }}</strong></span>
            </a>
            <a class="card card--hover item" appSpotlight [href]="site.social.facebook" target="_blank" rel="noopener">
              <span class="icon-tile fb"><app-icon name="facebook" /></span>
              <span><small>Facebook</small><strong>{{ t().contact.facebookValue }}</strong></span>
            </a>
            <a class="card card--hover item wide" appSpotlight [href]="site.mapsUrl" target="_blank" rel="noopener">
              <span class="icon-tile"><app-icon name="map-pin" /></span>
              <span><small>{{ t().contact.address }}</small><strong>{{ t().contact.addressValue }}</strong></span>
            </a>
            <div class="card item wide hours">
              <span class="icon-tile"><app-icon name="clock" /></span>
              <span><small>{{ t().hours.title }}</small><app-hours /></span>
            </div>
          </div>
        </div>

        <div class="map card" appReveal="2">
          @if (showMap()) {
            <iframe [src]="mapUrl" title="Google Maps — CNC Service" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
          } @else {
            <div class="map-placeholder bg-grid">
              <div class="pin"><app-icon name="map-pin" /></div>
              <button type="button" class="btn btn--primary" (click)="showMap.set(true)"><app-icon name="map-pin" />{{ t().contact.showMap }}</button>
              <a class="link-arrow" [href]="site.mapsUrl" target="_blank" rel="noopener">{{ t().contact.openMaps }} <app-icon name="external" /></a>
              <small class="muted">{{ t().contact.mapNote }}</small>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: 1fr 1.1fr; gap: clamp(32px, 5vw, 64px); align-items: stretch; }
    /* Two cards per row only when each gets enough room (phone numbers never break) */
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 14px; margin-top: 32px; }
    .item { display: flex; gap: 14px; align-items: center; padding: 18px; border-radius: var(--radius); overflow: hidden; }
    .item small { display: block; color: var(--muted); font-size: .8rem; }
    .item strong { display: block; font-weight: 650; overflow-wrap: anywhere; }
    .item strong.ltr { white-space: nowrap; }
    .item.wide { grid-column: 1 / -1; }
    .item.hours small { margin-bottom: 2px; }
    .icon-tile { width: 46px; height: 46px; --icon-size: 22px; flex: none; }
    .icon-tile.wa { background: rgb(37 211 102 / .14); color: #25d366; }
    .icon-tile.li { background: rgb(10 102 194 / .14); color: #0a66c2; }
    :host-context([data-theme='dark']) .icon-tile.li { color: #4c9be8; }
    .icon-tile.fb { background: rgb(24 119 242 / .14); color: #1877f2; }
    :host-context([data-theme='dark']) .icon-tile.fb { color: #5aa0f7; }
    .map { min-height: 420px; overflow: hidden; border-radius: var(--radius-lg); }
    iframe { width: 100%; height: 100%; min-height: 420px; border: 0; filter: var(--map-filter, none); }
    :host-context([data-theme='dark']) iframe { filter: invert(.9) hue-rotate(180deg) saturate(.6); }
    .map-placeholder { height: 100%; min-height: 420px; display: grid; place-content: center; justify-items: center; gap: 16px; padding: 32px; text-align: center; }
    .pin { display: grid; place-items: center; width: 72px; height: 72px; border-radius: 50%; background: var(--accent-soft); color: var(--accent);
      --icon-size: 34px; animation: bob 2.4s ease-in-out infinite; box-shadow: 0 0 0 12px var(--accent-soft); }
    @keyframes bob { 50% { transform: translateY(-6px); } }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactSection {
  /** Show the eyebrow and title (hidden on the contact page, whose hero already says it) */
  readonly heading = input(true);
  protected readonly t = inject(I18n).t;
  protected readonly site = SITE;
  protected readonly showMap = signal(false);
  protected readonly mapUrl = inject(DomSanitizer).bypassSecurityTrustResourceUrl(SITE.mapsEmbed);
}
