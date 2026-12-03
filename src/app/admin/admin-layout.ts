import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { I18n } from '../core/i18n/i18n.service';
import { ThemeService } from '../core/theme.service';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';
import { AdminService } from './admin.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo],
  template: `
    <header class="top">
      <div class="inner">
        <a routerLink="/admin" class="brand"><app-logo /><span class="tag">Espace admin</span></a>
        <nav aria-label="Espace admin">
          <a routerLink="/admin" routerLinkActive="on" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }" title="Demandes">
            <app-icon name="inbox" /><span>Demandes</span>
          </a>
          <a routerLink="/admin/statistiques" routerLinkActive="on" ariaCurrentWhenActive="page" title="Statistiques">
            <app-icon name="chart" /><span>Statistiques</span>
          </a>
          <a routerLink="/admin/avis" routerLinkActive="on" ariaCurrentWhenActive="page" title="Avis">
            <app-icon name="star" /><span>Avis</span>
            @if (admin.pendingReviews() > 0) { <b class="count" [attr.aria-label]="admin.pendingReviews() + ' en attente'">{{ admin.pendingReviews() }}</b> }
          </a>
        </nav>
        <div class="tools">
          <span class="who muted">{{ admin.email() }}</span>
          <!-- Opens the public site in a new tab: a button, apart from the admin pages -->
          <a class="btn btn--sm site" href="/fr" target="_blank" rel="noopener" title="Voir le site (nouvel onglet)"><app-icon name="external" /><span>Voir le site</span></a>
          <button class="icon-btn" type="button" (click)="theme.toggle()" [attr.aria-label]="theme.theme() === 'dark' ? 'Mode clair' : 'Mode sombre'">
            <app-icon [name]="theme.theme() === 'dark' ? 'sun' : 'moon'" />
          </button>
          <button class="btn btn--sm" type="button" (click)="admin.logout()"><app-icon name="logout" /><span>Déconnexion</span></button>
        </div>
      </div>
    </header>
    <main><router-outlet /></main>
  `,
  styles: `
    :host { display: block; min-height: 100vh; background: var(--bg); }
    .top { position: sticky; top: 0; z-index: 50; border-bottom: 1px solid var(--border); background: var(--glass); backdrop-filter: blur(14px); }
    .inner { display: flex; align-items: center; gap: 24px; width: min(100% - 32px, 1360px); margin-inline: auto; height: 68px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .tag { padding: 4px 10px; border-radius: 99px; background: var(--accent-soft); color: var(--accent); font-size: .75rem; font-weight: 700; }
    /* Navigation: one framed group of tabs; the current page stands out (raised, orange icon) */
    nav { --tab-on: var(--surface-3); display: flex; gap: 4px; margin-inline: auto; padding: 4px;
      border: 1px solid var(--border); border-radius: 14px; background: var(--surface-2); }
    :host-context([data-theme='light']) nav { --tab-on: var(--surface); }
    nav a { position: relative; display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 10px;
      color: var(--muted); font-weight: 600; font-size: .95rem; --icon-size: 18px;
      transition: background-color .2s var(--ease), color .2s var(--ease), box-shadow .2s var(--ease); }
    nav a:hover { color: var(--text); background: color-mix(in srgb, var(--tab-on) 55%, transparent); }
    nav a.on { color: var(--text); background: var(--tab-on);
      box-shadow: 0 1px 2px rgb(0 0 0 / .08), 0 6px 16px -8px rgb(0 0 0 / .35), inset 0 0 0 1px var(--border); }
    nav a.on app-icon { color: var(--accent); }
    nav a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .count { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 99px; background: var(--accent); color: var(--on-accent);
      font-size: .72rem; line-height: 20px; text-align: center; }
    .tools { display: flex; align-items: center; gap: 10px; }
    .who { font-size: .85rem; }
    main { width: min(100% - 32px, 1360px); margin-inline: auto; padding-block: 28px 64px; }
    @media (max-width: 1180px) { .who { display: none; } }
    @media (max-width: 900px) { .tag, nav span, .tools .btn span { display: none; } .inner { gap: 12px; } nav a { padding: 8px 12px; } }
    /* Phone: the tabs get their own full-width row, with their names */
    @media (max-width: 640px) {
      .inner { flex-wrap: wrap; height: auto; padding-block: 10px; row-gap: 10px; }
      .brand { margin-inline-end: auto; }
      nav { order: 3; width: 100%; margin: 0; }
      nav a { flex: 1; justify-content: center; gap: 6px; padding: 8px 6px; font-size: .84rem; --icon-size: 16px; }
      nav span { display: inline; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayout {
  protected readonly admin = inject(AdminService);
  protected readonly theme = inject(ThemeService);

  constructor() {
    inject(I18n).use('fr');
    inject(Title).setTitle('Espace admin — CNC Service');
    inject(Meta).updateTag({ name: 'robots', content: 'noindex, nofollow' });
    // Number of reviews waiting for approval, for the menu badge
    this.admin.reviews('pending').subscribe({ error: () => undefined });
  }
}
