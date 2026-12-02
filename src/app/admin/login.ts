import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { I18n } from '../core/i18n/i18n.service';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';
import { AdminService } from './admin.service';

@Component({
  selector: 'app-admin-login',
  imports: [RouterLink, Icon, Logo],
  template: `
    <div class="wrap bg-grid">
      <form class="card box" (submit)="$event.preventDefault(); submit()">
        <app-logo />
        <div>
          <h1 class="h3">Espace administrateur</h1>
          <p class="muted">Connectez-vous pour gérer les demandes d’intervention.</p>
        </div>
        <div class="field">
          <label for="email">E-mail</label>
          <input id="email" class="input" type="email" autocomplete="username" required [value]="email()" (input)="email.set(v($event))" />
        </div>
        <div class="field">
          <label for="password">Mot de passe</label>
          <div class="pw">
            <input id="password" class="input" [type]="show() ? 'text' : 'password'" autocomplete="current-password" required
              [value]="password()" (input)="password.set(v($event))" />
            <button type="button" class="eye" (click)="show.set(!show())" [attr.aria-label]="show() ? 'Masquer' : 'Afficher'"><app-icon [name]="show() ? 'eye-off' : 'eye'" /></button>
          </div>
        </div>
        @if (error()) {
          <div class="alert" role="alert"><app-icon name="alert" /><span>{{ error() }}</span></div>
        }
        <button class="btn btn--primary btn--lg" type="submit" [disabled]="loading()">
          <app-icon [name]="loading() ? 'loader' : 'lock'" [class.spin]="loading()" />Se connecter
        </button>
        <a routerLink="/fr" class="back muted"><app-icon name="arrow-left" />Retour au site</a>
      </form>
    </div>
  `,
  styles: `
    .wrap { min-height: 100vh; display: grid; place-items: center; padding: 24px; background-color: var(--bg); }
    .box { width: min(100%, 420px); display: grid; gap: 20px; padding: 36px; box-shadow: var(--shadow); }
    .pw { position: relative; }
    .pw .input { padding-inline-end: 48px; }
    .eye { position: absolute; inset-inline-end: 6px; top: 50%; translate: 0 -50%; display: grid; place-items: center; width: 40px; height: 40px;
      border: 0; background: none; color: var(--muted); --icon-size: 18px; }
    .back { display: inline-flex; align-items: center; gap: 6px; justify-self: center; font-size: .9rem; --icon-size: 16px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLogin {
  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly show = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  constructor() {
    inject(I18n).use('fr');
    inject(Title).setTitle('Connexion — CNC Service');
    inject(Meta).updateTag({ name: 'robots', content: 'noindex, nofollow' });
  }

  protected submit(): void {
    this.loading.set(true);
    this.error.set('');
    this.admin.login(this.email(), this.password()).subscribe({
      next: () => this.router.navigate(['/admin']),
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(
          e.status === 401 ? 'E-mail ou mot de passe incorrect.'
          : e.status === 429 ? 'Trop de tentatives. Réessayez dans 15 minutes.'
          : e.status === 503 ? 'Accès admin non configuré sur le serveur (npm run setup-admin).'
          : 'Serveur injoignable. Vérifiez que le backend est démarré.',
        );
      },
    });
  }

  protected v(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
