import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, PLATFORM_ID, afterNextRender, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { I18n } from '../core/i18n/i18n.service';
import { ThemeService } from '../core/theme.service';
import { LANG_NAMES, Lang, SITE } from '../core/site';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, Icon, Logo],
  templateUrl: './header.html',
  styleUrl: './header.css',
  host: {
    '[class.scrolled]': 'scrolled()',
    '[class.menu-open]': 'menuOpen()',
    '(document:keydown.escape)': 'closeAll()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(ThemeService);
  protected readonly t = this.i18n.t;
  protected readonly site = SITE;
  protected readonly langNames = LANG_NAMES;
  protected readonly scrolled = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly langOpen = signal(false);
  protected readonly progress = signal(0);

  protected readonly links = [
    { path: '', key: 'home', exact: true },
    { path: 'services', key: 'services', exact: false },
    { path: 'a-propos', key: 'about', exact: false },
    { path: 'contact', key: 'contact', exact: false },
    { path: 'suivi', key: 'track', exact: false },
  ] as const;

  constructor() {
    const doc = inject(DOCUMENT);
    const browser = isPlatformBrowser(inject(PLATFORM_ID));

    const destroyRef = inject(DestroyRef);
    const sub = inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.closeAll());
    destroyRef.onDestroy(() => sub.unsubscribe());

    // Lock page scroll while the mobile menu is open
    effect(() => {
      if (browser) doc.body.style.overflow = this.menuOpen() ? 'hidden' : '';
    });

    afterNextRender(() => {
      let frame = 0;
      const onScroll = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const max = doc.documentElement.scrollHeight - innerHeight;
          this.scrolled.set(scrollY > 12);
          this.progress.set(max > 0 ? Math.min(1, scrollY / max) : 0);
        });
      };
      addEventListener('scroll', onScroll, { passive: true });
      onScroll();
      destroyRef.onDestroy(() => {
        removeEventListener('scroll', onScroll);
        cancelAnimationFrame(frame);
        doc.body.style.overflow = '';
      });
    });
  }

  protected setLang(lang: Lang): void {
    this.langOpen.set(false);
    if (lang !== this.i18n.lang()) this.i18n.switchTo(lang);
  }

  protected closeAll(): void {
    this.menuOpen.set(false);
    this.langOpen.set(false);
  }
}
