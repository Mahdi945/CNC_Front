import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { I18n } from '../core/i18n/i18n.service';
import { SITE } from '../core/site';
import { Icon } from '../shared/icon';

/**
 * WhatsApp button (and call button on phones). Appears once the visitor scrolls past the hero,
 * so it never covers the hero buttons, and stays hidden on the request and contact pages, which show every option.
 */
@Component({
  selector: 'app-floating-actions',
  imports: [Icon],
  host: { '[class.show]': 'visible()', '[attr.aria-hidden]': '!visible()', '[attr.inert]': 'visible() ? null : ""' },
  template: `
    <a class="fab call" [href]="'tel:' + site.phone" [attr.aria-label]="t().common.call + ' ' + site.phoneDisplay">
      <app-icon name="phone" />
    </a>
    <a class="fab wa" [href]="'https://wa.me/' + site.whatsapp" target="_blank" rel="noopener" aria-label="WhatsApp">
      <app-icon name="whatsapp" />
      <span class="tip">{{ t().cta.whatsapp }}</span>
    </a>
  `,
  styles: `
    :host { position: fixed; inset-inline-end: 20px; bottom: calc(20px + env(safe-area-inset-bottom)); z-index: 90; display: grid; gap: 12px;
      opacity: 0; transform: translateY(20px) scale(.9); pointer-events: none; transition: opacity .35s, transform .35s var(--ease); }
    :host(.show) { opacity: 1; transform: none; pointer-events: auto; }
    .fab { position: relative; display: grid; place-items: center; width: 58px; height: 58px; border-radius: 50%;
      box-shadow: 0 12px 30px -8px rgb(0 0 0 / .45); transition: transform .25s var(--ease); --icon-size: 28px; }
    .fab:hover { transform: scale(1.08); }
    .wa { background: #25d366; color: #fff; }
    .wa::before { content: ''; position: absolute; inset: 0; border-radius: 50%; background: #25d366; z-index: -1; opacity: 0; }
    :host(.show) .wa::before { animation: pulse-ring 2.2s ease-out infinite; }
    .call { display: none; background: var(--accent); color: var(--on-accent); --icon-size: 24px; }
    .tip { position: absolute; inset-inline-end: calc(100% + 12px); padding: 8px 12px; border-radius: 10px; background: var(--surface);
      color: var(--text); border: 1px solid var(--border); font-size: .88rem; font-weight: 600; white-space: nowrap;
      opacity: 0; transform: translateX(6px); transition: opacity .2s, transform .2s; pointer-events: none; box-shadow: var(--shadow); }
    .wa:hover .tip { opacity: 1; transform: none; }
    @media (max-width: 700px) { .call { display: grid; } .fab { width: 54px; height: 54px; } .tip { display: none; } }
    @media (max-width: 400px) { :host { inset-inline-end: 14px; gap: 10px; } .fab { width: 48px; height: 48px; --icon-size: 24px; } .call { --icon-size: 21px; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FloatingActions {
  protected readonly t = inject(I18n).t;
  protected readonly site = SITE;
  private readonly scrolled = signal(false);
  private readonly onRequestPage = signal(false);
  protected readonly visible = computed(() => this.scrolled() && !this.onRequestPage());

  constructor() {
    const router = inject(Router);
    const check = () => this.onRequestPage.set(/^\/\w\w\/(demande|contact)/.test(router.url));
    check();
    const sub = router.events.subscribe((e) => e instanceof NavigationEnd && check());
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => sub.unsubscribe());
    afterNextRender(() => {
      const onScroll = () => this.scrolled.set(window.scrollY > window.innerHeight * 0.6);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      destroyRef.onDestroy(() => window.removeEventListener('scroll', onScroll));
    });
  }
}
