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
        <nav>
          <a routerLink="/admin" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }"><app-icon name="inbox" /><span>Demandes</span></a>
          <a routerLink="/admin/statistiques" routerLinkActive="on"><app-icon name="chart" /><span>Statistiques</span></a>
          <a routerLink="/admin/avis" routerLinkActive="on"><app-icon name="star" /><span>Avis</span>
            @if (admin.pendingReviews() > 0) { <b class="count" [attr.aria-label]="admin.pendingReviews() + ' en attente'">{{ admin.pendingReviews() }}</b> }
          </a>
          <a href="/fr" target="_blank"><app-icon name="external" /><span>Voir le site</span></a>
        </nav>
        <div class="tools">
          <span class="who muted">{{ admin.email() }}</span>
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
    nav { display: flex; gap: 4px; margin-inline: auto; }
    nav a { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 10px; color: var(--text-2); font-weight: 600; --icon-size: 18px; }
    nav a:hover, nav a.on { background: var(--surface-2); color: var(--text); }
    .count { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 99px; background: var(--accent); color: var(--on-accent);
      font-size: .72rem; line-height: 20px; text-align: center; }
    .tools { display: flex; align-items: center; gap: 10px; }
    .who { font-size: .85rem; }
    main { width: min(100% - 32px, 1360px); margin-inline: auto; padding-block: 28px 64px; }
    @media (max-width: 900px) { .who, .tag, nav span, .tools .btn span { display: none; } .inner { gap: 12px; } }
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
