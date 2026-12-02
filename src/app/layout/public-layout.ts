import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { I18n } from '../core/i18n/i18n.service';
import { Seo } from '../core/seo.service';
import { PageKey } from '../core/site';
import { Header } from './header';
import { Footer } from './footer';
import { FloatingActions } from './floating-actions';

/** Shell of every public page: header, page, footer, floating buttons. Also keeps SEO tags in sync. */
@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, Header, Footer, FloatingActions],
  template: `
    <app-header />
    <main id="main" tabindex="-1">
      <router-outlet />
    </main>
    <app-footer />
    <app-floating-actions />
  `,
  styles: `main { display: block; min-height: 70vh; outline: none; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicLayout {
  constructor() {
    const router = inject(Router);
    const route = inject(ActivatedRoute);
    const i18n = inject(I18n);
    const seo = inject(Seo);

    const page = toSignal(
      router.events.pipe(
        filter((e) => e instanceof NavigationEnd),
        map(() => {
          let r = route.snapshot;
          while (r.firstChild) r = r.firstChild;
          return { key: (r.data['page'] ?? 'notFound') as PageKey, path: (r.data['path'] ?? '') as string };
        }),
      ),
    );

    effect(() => {
      const p = page();
      i18n.lang(); // re-run when the language changes
      if (!p) return;
      seo.update(p.key, p.path, { noindex: p.key === 'notFound' });
      seo.setJsonLd('business', seo.localBusiness());
      seo.setJsonLd('faq', p.key === 'home' ? seo.faq() : null);
    });
  }
}
