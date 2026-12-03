import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../core/i18n/i18n.service';
import { SITE } from '../core/site';
import { PORTRAIT, src } from '../core/content';
import { Icon } from './icon';

let nextId = 0;

/**
 * "Contact Mongi Bey" button: opens a small card with every way to reach him (call, WhatsApp, e-mail).
 * Uses the browser's popover (closes on outside click and Escape, works before the page is interactive);
 * on phones the card slides up from the bottom of the screen.
 */
@Component({
  selector: 'app-contact-menu',
  imports: [Icon, RouterLink],
  template: `
    <button #trigger type="button" class="btn btn--lg trigger" [attr.popovertarget]="id">
      <span class="ring"><app-icon name="phone" /></span>
      {{ t().contactMenu.button }}
      <app-icon name="chevron-down" class="chev" />
    </button>

    <div #pop class="pop" [id]="id" popover role="dialog" [attr.aria-label]="t().contactMenu.button" (beforetoggle)="onBeforeToggle($event)" (toggle)="onToggle($event)">
      <div class="who">
        <img [src]="portrait" alt="" width="48" height="48" loading="lazy" decoding="async" />
        <div>
          <strong>{{ site.owner }}</strong>
          <small>{{ t().contactMenu.role }}</small>
        </div>
        <button type="button" class="close" [attr.popovertarget]="id" popovertargetaction="hide" [attr.aria-label]="t().nav.close">
          <app-icon name="x" />
        </button>
      </div>

      <div class="row-wrap">
        <a class="row row--call" [href]="'tel:' + site.phone" (click)="close()">
          <span class="tile"><app-icon name="phone" /></span>
          <span class="txt">
            <span class="label">{{ t().common.call }} <strong class="ltr">{{ site.phoneDisplay }}</strong></span>
            <small>{{ t().contactMenu.callHint }}</small>
          </span>
        </a>
        <button type="button" class="copy" (click)="copy()" [attr.aria-label]="copied() ? t().contactMenu.copied : t().contactMenu.copy" [title]="copied() ? t().contactMenu.copied : t().contactMenu.copy">
          <app-icon [name]="copied() ? 'check' : 'copy'" />
        </button>
      </div>

      <a class="row row--wa" [href]="'https://wa.me/' + site.whatsapp" target="_blank" rel="noopener" (click)="close()">
        <span class="tile"><app-icon name="whatsapp" /></span>
        <span class="txt">
          <span class="label">WhatsApp <strong class="ltr">{{ site.whatsappDisplay }}</strong></span>
          <small>{{ t().contactMenu.waHint }}</small>
        </span>
      </a>

      <a class="row" [href]="'mailto:' + site.email" (click)="close()">
        <span class="tile"><app-icon name="mail" /></span>
        <span class="txt">
          <span class="label">{{ t().common.email }} <strong>{{ site.email }}</strong></span>
          <small>{{ t().contactMenu.emailHint }}</small>
        </span>
      </a>

      <a class="all" [routerLink]="i18n.link('contact')" (click)="close()">{{ t().contactMenu.all }} <app-icon name="arrow-right" class="flip-rtl" /></a>
    </div>
  `,
  styles: `
    :host { display: contents; }

    .trigger { --btn-bg: var(--surface); padding-inline: 10px 22px; gap: 12px; box-shadow: var(--shadow); }
    .ring { position: relative; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%;
      background: var(--accent-soft); color: var(--accent); --icon-size: 19px; }
    .ring::after { content: ''; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid var(--accent); opacity: 0;
      animation: ring-pulse 2.4s ease-out 1.5s infinite; }
    .chev { --icon-size: 18px; color: var(--muted); transition: rotate .25s var(--ease); }
    .trigger:has(+ .pop:popover-open) { border-color: var(--accent); }
    .trigger:has(+ .pop:popover-open) .chev { rotate: 180deg; }
    @keyframes ring-pulse { 0% { opacity: .7; transform: scale(.9); } 100% { opacity: 0; transform: scale(1.35); } }

    /* The card (popover: shown in the browser's top layer, so the hero never clips it) */
    .pop { position: fixed; inset: auto; left: var(--x, 50%); top: var(--y, 30%); width: min(380px, calc(100vw - 24px)); margin: 0;
      padding: 14px; border: 1px solid var(--border-strong); border-radius: var(--radius); background: var(--surface); color: var(--text);
      box-shadow: 0 30px 70px -20px rgb(0 0 0 / .45);
      opacity: 1; transform: none;
      transition: opacity .2s, transform .25s var(--ease), overlay .25s allow-discrete, display .25s allow-discrete; }
    .pop:not(:popover-open) { opacity: 0; transform: translateY(-6px) scale(.98); }
    @starting-style { .pop:popover-open { opacity: 0; transform: translateY(-6px) scale(.98); } }

    .who { display: flex; align-items: center; gap: 12px; padding: 4px 4px 12px; margin-bottom: 8px; border-bottom: 1px solid var(--border); }
    .who img { width: 48px; height: 48px; border-radius: 50%; object-fit: cover; object-position: top; border: 2px solid var(--accent); }
    .who div { flex: 1; min-width: 0; display: grid; }
    .who strong { font-family: var(--font-display); font-size: 1.05rem; }
    .who small { color: var(--muted); font-size: .84rem; }
    .close, .copy { border: 0; background: none; cursor: pointer; }
    .close { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; color: var(--muted); --icon-size: 18px; }
    .close:hover { background: var(--surface-2); color: var(--text); }

    .row { display: flex; align-items: center; gap: 12px; padding: 10px; border-radius: 12px; transition: background-color .2s; }
    .row:hover, .row:focus-visible { background: var(--surface-2); }
    .tile { flex: none; display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px;
      background: var(--surface-2); color: var(--text-2); --icon-size: 20px; }
    .row--call .tile { background: var(--accent); color: var(--on-accent); }
    .row--wa .tile { background: #25d366; color: #fff; }
    .txt { display: grid; min-width: 0; }
    .label { font-weight: 600; font-size: .95rem; overflow-wrap: anywhere; }
    .label strong { margin-inline-start: 4px; font-weight: 700; }
    .txt small { color: var(--muted); font-size: .82rem; }

    .row-wrap { display: flex; align-items: center; gap: 4px; }
    .row-wrap .row { flex: 1; min-width: 0; }
    .copy { flex: none; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 10px; color: var(--muted); --icon-size: 17px; }
    .copy:hover { background: var(--surface-2); color: var(--text); }

    .all { display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 8px; padding: 10px; border-top: 1px solid var(--border);
      color: var(--accent); font-weight: 600; font-size: .9rem; --icon-size: 16px; }
    .all:hover { text-decoration: underline; }

    /* Phones: full-width trigger, card slides up from the bottom of the screen */
    @media (max-width: 640px) {
      .trigger { flex: 1 1 100%; }
      .pop { left: 0; right: 0; top: auto; bottom: 0; width: 100%; max-width: none;
        padding-bottom: calc(14px + env(safe-area-inset-bottom)); border-radius: var(--radius-lg) var(--radius-lg) 0 0; border-bottom: 0; }
      .pop:not(:popover-open) { transform: translateY(100%); }
      @starting-style { .pop:popover-open { transform: translateY(100%); } }
      .pop::backdrop { background: rgb(0 0 0 / .45); }
    }
    @media (prefers-reduced-motion: reduce) { .ring::after { animation: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactMenu {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly site = SITE;
  protected readonly portrait = src(PORTRAIT, 480);
  protected readonly id = `contact-menu-${nextId++}`;
  protected readonly copied = signal(false);

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly pop = viewChild.required<ElementRef<HTMLElement>>('pop');
  private readonly place = () => this.position();
  private copiedTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stopFollowing();
      clearTimeout(this.copiedTimer);
    });
  }

  /** Places the card before it is painted (its height is not known yet, so an estimate), then again once shown */
  protected onBeforeToggle(e: Event) {
    if ((e as ToggleEvent).newState === 'open') this.position(340);
  }

  protected onToggle(e: Event) {
    if ((e as ToggleEvent).newState === 'open') {
      this.position();
      window.addEventListener('scroll', this.place, { passive: true });
      window.addEventListener('resize', this.place, { passive: true });
    } else {
      this.stopFollowing();
    }
  }

  protected close() {
    this.pop().nativeElement.hidePopover?.();
  }

  protected async copy() {
    try {
      await navigator.clipboard.writeText(this.site.phoneDisplay);
      this.copied.set(true);
      clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(() => this.copied.set(false), 1800);
    } catch {
      /* clipboard refused: the number stays visible on the card */
    }
  }

  /** Puts the card under the button (above it when there is no room below), inside the screen */
  private position(estimatedHeight?: number) {
    const pop = this.pop().nativeElement;
    const r = this.trigger().nativeElement.getBoundingClientRect();
    const m = 12;
    const vw = document.documentElement.clientWidth;
    const w = pop.offsetWidth || Math.min(380, vw - 24);
    const h = pop.offsetHeight || estimatedHeight || 0;
    const rtl = getComputedStyle(pop).direction === 'rtl';
    const x = Math.min(Math.max(m, rtl ? r.right - w : r.left), vw - w - m);
    let y = r.bottom + 8;
    if (y + h > window.innerHeight - m && r.top - 8 - h >= m) y = r.top - 8 - h;
    pop.style.setProperty('--x', `${x}px`);
    pop.style.setProperty('--y', `${y}px`);
  }

  private stopFollowing() {
    if (typeof window === 'undefined') return;
    window.removeEventListener('scroll', this.place);
    window.removeEventListener('resize', this.place);
  }
}
