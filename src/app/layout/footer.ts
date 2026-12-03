import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../core/i18n/i18n.service';
import { SITE } from '../core/site';
import { SERVICES } from '../core/content';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';
import { Hours } from '../shared/hours';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Icon, Logo, Hours],
  template: `
    <footer class="footer">
      <div class="glow" aria-hidden="true"></div>
      <div class="container grid">
        <div class="about">
          <a [routerLink]="i18n.link()"><app-logo /></a>
          <p class="muted">{{ t().footer.tagline }}</p>
          <p class="zone"><app-icon name="map-pin" /><span>{{ t().footer.zone }}</span></p>
          <div class="social">
            <a class="icon-btn" [href]="site.social.linkedin" target="_blank" rel="noopener" aria-label="LinkedIn"><app-icon name="linkedin" /></a>
            <a class="icon-btn" [href]="site.social.facebook" target="_blank" rel="noopener" aria-label="Facebook"><app-icon name="facebook" /></a>
            <a class="icon-btn" [href]="'https://wa.me/' + site.whatsapp" target="_blank" rel="noopener" aria-label="WhatsApp"><app-icon name="whatsapp" /></a>
          </div>
        </div>

        <nav [attr.aria-label]="t().footer.navTitle">
          <h2>{{ t().footer.navTitle }}</h2>
          <a [routerLink]="i18n.link()">{{ t().nav.home }}</a>
          <a [routerLink]="i18n.link('services')">{{ t().nav.services }}</a>
          <a [routerLink]="i18n.link('a-propos')">{{ t().nav.about }}</a>
          <a [routerLink]="i18n.link('contact')">{{ t().nav.contact }}</a>
          <a [routerLink]="i18n.link('demande')">{{ t().nav.cta }}</a>
          <a [routerLink]="i18n.link('suivi')">{{ t().nav.track }}</a>
        </nav>

        <nav [attr.aria-label]="t().footer.servicesTitle">
          <h2>{{ t().footer.servicesTitle }}</h2>
          @for (s of services; track s.key) {
            <a [routerLink]="i18n.link('services')" [fragment]="s.key">{{ t().services[s.key].title }}</a>
          }
        </nav>

        <div class="contact">
          <h2>{{ t().footer.contactTitle }}</h2>
          <a [href]="'tel:' + site.phone"><app-icon name="phone" /><span class="ltr">{{ site.phoneDisplay }}</span></a>
          <a [href]="'https://wa.me/' + site.whatsapp" target="_blank" rel="noopener"><app-icon name="whatsapp" /><span class="ltr">{{ site.whatsappDisplay }}</span></a>
          <a [href]="'mailto:' + site.email"><app-icon name="mail" /><span>{{ site.email }}</span></a>
          <a [href]="site.mapsUrl" target="_blank" rel="noopener"><app-icon name="map-pin" /><span>{{ t().contact.addressValue }}</span></a>
          <p class="hours"><app-icon name="clock" /><app-hours class="compact" /></p>
        </div>
      </div>

      <div class="container bottom">
        <p>© {{ year }} CNC Service — Mongi Bey. {{ t().footer.rights }}</p>
        <a routerLink="/admin" class="admin" rel="nofollow"><app-icon name="lock" />Admin</a>
      </div>
    </footer>
  `,
  styles: `
    .zone { display: flex; gap: 8px; align-items: flex-start; margin: 12px 0 0; color: var(--muted); font-size: .85rem; line-height: 1.55; --icon-size: 16px; }
    .zone app-icon { flex: none; margin-top: 2px; color: var(--accent); }
    .footer { position: relative; overflow: hidden; border-top: 1px solid var(--border); background: var(--bg-2); padding-top: 72px; }
    .glow { position: absolute; inset: -40% auto auto 50%; width: 900px; height: 500px; transform: translateX(-50%);
      background: radial-gradient(ellipse, var(--glow), transparent 60%); opacity: .5; pointer-events: none; }
    .grid { position: relative; display: grid; grid-template-columns: 1.4fr 1fr 1.2fr 1.3fr; gap: 40px; padding-bottom: 48px; }
    .about { display: grid; gap: 18px; align-content: start; }
    .about p { max-width: 320px; }
    .social { display: flex; gap: 10px; }
    h2 { font-size: .82rem; text-transform: uppercase; letter-spacing: .12em; color: var(--muted); margin-bottom: 16px; font-family: var(--font-body); font-weight: 650; }
    nav, .contact { display: grid; gap: 10px; align-content: start; }
    nav a, .contact a { color: var(--text-2); width: fit-content; transition: color .2s; }
    nav a:hover, .contact a:hover { color: var(--accent); }
    .contact a { display: flex; gap: 10px; align-items: flex-start; --icon-size: 18px; }
    .contact app-icon { color: var(--accent); margin-top: 3px; }
    .hours { display: flex; gap: 10px; align-items: flex-start; margin: 4px 0 0; color: var(--text-2); --icon-size: 18px; }
    .bottom { position: relative; display: flex; justify-content: space-between; align-items: center; gap: 16px;
      padding-block: 24px calc(24px + env(safe-area-inset-bottom)); border-top: 1px solid var(--border); color: var(--muted); font-size: .9rem; }
    .admin { display: inline-flex; align-items: center; gap: 6px; padding-block: 6px; --icon-size: 14px; opacity: .7; }
    .admin:hover { opacity: 1; color: var(--text); }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 560px) { .grid { grid-template-columns: 1fr; } .bottom { flex-direction: column; text-align: center; padding-bottom: 96px; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly site = SITE;
  protected readonly services = SERVICES;
  protected readonly year = new Date().getFullYear();
}
