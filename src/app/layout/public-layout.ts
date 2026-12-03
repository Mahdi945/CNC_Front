import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { I18n } from '../core/i18n/i18n.service';
import { Seo } from '../core/seo.service';
import { Analytics } from '../core/analytics.service';
import { PageKey } from '../core/site';
import { Header } from './header';
import { Footer } from './footer';

/** Shell of every public page: header, page, footer. Also keeps SEO tags in sync. */
@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, Header, Footer],
  template: `
    <app-header />
    <main id="main" tabindex="-1">
      <router-outlet />
    </main>
    <app-footer />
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
    // Visit statistics (browser only, public pages only)
    inject(Analytics).start(inject(DestroyRef));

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
