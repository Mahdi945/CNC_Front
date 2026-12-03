import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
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
          <!-- Opens the public site in a new tab: a button, apart from the admin pages -->
          <a class="btn btn--sm site" href="/fr" target="_blank" rel="noopener" title="Voir le site (nouvel onglet)"><app-icon name="external" /><span>Voir le site</span></a>
          <!-- Light / dark: the button shows the mode it switches to (night blue with a moon, or a warm sun) -->
          <button class="theme" type="button" (click)="theme.toggle()" [attr.data-mode]="theme.theme()"
            [attr.aria-label]="theme.theme() === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'"
            [title]="theme.theme() === 'dark' ? 'Mode clair' : 'Mode sombre'">
            <app-icon [name]="theme.theme() === 'dark' ? 'sun' : 'moon'" />
          </button>
          <span class="sep" aria-hidden="true"></span>
          <!-- Account: the profile picture opens a small menu (address, log out) -->
          <div class="account">
            <button class="avatar-btn" type="button" (click)="toggleMenu()" aria-haspopup="menu" [attr.aria-expanded]="menuOpen()"
              aria-controls="account-menu" title="Mon compte">
              <span class="avatar" aria-hidden="true">{{ initial() }}</span>
              <app-icon name="chevron-down" class="chev" [class.up]="menuOpen()" />
              <span class="sr-only">Mon compte</span>
            </button>
            @if (menuOpen()) {
              <div class="menu" id="account-menu" role="menu" aria-label="Mon compte">
                <div class="menu-head">
                  <span class="avatar avatar--lg" aria-hidden="true">{{ initial() }}</span>
                  <span class="who"><small>Connecté en tant que</small><strong>{{ admin.email() }}</strong></span>
                </div>
                <button class="menu-item danger" type="button" role="menuitem" (click)="logout()"><app-icon name="logout" />Déconnexion</button>
              </div>
            }
          </div>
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
    .tools .site { height: 40px; }
    /* Light / dark button: night blue with a moon in light mode, warm sun in dark mode */
    .theme { display: inline-grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; border: 1px solid transparent; cursor: pointer;
      --icon-size: 19px; transition: transform .2s var(--ease), box-shadow .2s var(--ease), background-color .2s; }
    .theme[data-mode='light'] { background: #13213a; color: #ffd27a; box-shadow: 0 6px 16px -8px rgb(19 33 58 / .7); }
    .theme[data-mode='light']:hover { background: #1c2f50; }
    .theme[data-mode='dark'] { background: rgb(255 196 0 / .14); color: #ffc53d; border-color: rgb(255 196 0 / .3); }
    .theme[data-mode='dark']:hover { background: rgb(255 196 0 / .22); }
    .theme:hover { transform: translateY(-1px); }
    .theme:focus-visible, .avatar-btn:focus-visible, .menu-item:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .sep { width: 1px; height: 26px; background: var(--border-strong); }
    /* Account */
    .account { position: relative; }
    .avatar-btn { display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 8px 0 3px; border: 1px solid var(--border); border-radius: 99px;
      background: var(--surface); color: var(--muted); cursor: pointer; --icon-size: 16px; transition: border-color .2s, background-color .2s; }
    .avatar-btn:hover, .avatar-btn[aria-expanded='true'] { border-color: var(--accent); color: var(--text); }
    .avatar { display: inline-grid; place-items: center; width: 32px; height: 32px; border-radius: 50%;
      background: linear-gradient(135deg, var(--accent), #ffb347); color: #1a1205; font-weight: 800; font-size: .95rem; }
    .avatar--lg { width: 42px; height: 42px; font-size: 1.15rem; flex: none; }
    .chev { transition: transform .2s var(--ease); }
    .chev.up { transform: rotate(180deg); }
    .menu { position: absolute; top: calc(100% + 10px); inset-inline-end: 0; z-index: 60; width: 280px; padding: 8px;
      border: 1px solid var(--border); border-radius: 16px; background: var(--surface); box-shadow: var(--shadow);
      animation: drop .16s var(--ease); }
    @keyframes drop { from { opacity: 0; transform: translateY(-6px); } }
    @media (prefers-reduced-motion: reduce) { .menu { animation: none; } }
    .menu-head { display: flex; align-items: center; gap: 12px; padding: 10px 10px 14px; margin-bottom: 6px; border-bottom: 1px solid var(--border); }
    .who { display: grid; min-width: 0; }
    .who small { color: var(--muted); font-size: .78rem; }
    .who strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .92rem; }
    .menu-item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; border: 0; border-radius: 10px;
      background: none; color: var(--text); font: inherit; font-weight: 600; text-align: start; cursor: pointer; --icon-size: 18px; }
    .menu-item:hover { background: var(--surface-2); }
    .menu-item.danger { color: var(--danger); }
    .menu-item.danger:hover { background: rgb(239 68 68 / .1); }
    main { width: min(100% - 32px, 1360px); margin-inline: auto; padding-block: 28px 64px; }
    @media (max-width: 900px) { .tag, nav span, .tools .btn span { display: none; } .inner { gap: 12px; } nav a { padding: 8px 12px; } .sep { display: none; } }
    /* Phone: the tabs get their own full-width row, with their names */
    @media (max-width: 640px) {
      .inner { flex-wrap: wrap; height: auto; padding-block: 10px; row-gap: 10px; }
      .brand { margin-inline-end: auto; }
      nav { order: 3; width: 100%; margin: 0; }
      nav a { flex: 1; justify-content: center; gap: 6px; padding: 8px 6px; font-size: .84rem; --icon-size: 16px; }
      nav span { display: inline; }
    }
  `,
  host: { '(document:pointerdown)': 'outside($event)', '(document:keydown.escape)': 'closeMenu(true)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayout {
  protected readonly admin = inject(AdminService);
  protected readonly theme = inject(ThemeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Account menu (profile picture) */
  protected readonly menuOpen = signal(false);
  /** First letter of the account's address, shown as the profile picture */
  protected readonly initial = computed(() => (this.admin.email() ?? 'A').trim().charAt(0).toUpperCase() || 'A');

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
    // Keyboard users land on the menu's first item
    if (this.menuOpen()) setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('.menu-item')?.focus());
  }

  /** Escape closes the menu and gives the focus back to the profile button */
  protected closeMenu(refocus = false): void {
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    if (refocus) this.host.nativeElement.querySelector<HTMLElement>('.avatar-btn')?.focus();
  }

  /** A click anywhere outside the account area closes the menu */
  protected outside(e: Event): void {
    if (this.menuOpen() && !this.host.nativeElement.querySelector('.account')?.contains(e.target as Node)) this.menuOpen.set(false);
  }

  protected logout(): void {
    this.menuOpen.set(false);
    this.admin.logout();
  }

  constructor() {
    inject(I18n).use('fr');
    inject(Title).setTitle('Espace admin — CNC Service');
    inject(Meta).updateTag({ name: 'robots', content: 'noindex, nofollow' });
    // Number of reviews waiting for approval, for the menu badge
    this.admin.reviews('pending').subscribe({ error: () => undefined });
  }
}
