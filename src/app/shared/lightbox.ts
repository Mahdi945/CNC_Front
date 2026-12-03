import { ChangeDetectionStrategy, Component, DOCUMENT, OnDestroy, OnInit, computed, inject, input, model } from '@angular/core';
import { I18n } from '../core/i18n/i18n.service';
import { Photo, src, srcset } from '../core/content';
import { Icon } from './icon';

/** Full-screen photo viewer with keyboard (← → Esc) and swipe navigation. */
@Component({
  selector: 'app-lightbox',
  imports: [Icon],
  template: `
    <div class="backdrop" (click)="close()"></div>
    <figure role="dialog" aria-modal="true" [attr.aria-label]="caption()">
      @let p = current();
      <img [src]="src(p, 1600)" [srcset]="srcset(p)" sizes="92vw" [alt]="caption()"
        (pointerdown)="downX = $event.clientX" (pointerup)="swipe($event.clientX)" />
      <figcaption>
        @if (p.credit; as c) {
          <span class="badge badge--muted">{{ t().gallery.illustration }}</span>
          {{ caption() }}
          <a class="credit" [href]="c.url" target="_blank" rel="noopener">{{ t().gallery.credit }} : {{ c.author }} · {{ c.license }}</a>
        } @else {
          <span class="badge"><app-icon name="check" />{{ t().gallery.real }}</span>
          {{ caption() }}
        }
        <span class="count ltr">{{ index() + 1 }} / {{ photos().length }}</span>
      </figcaption>
    </figure>
    <button class="icon-btn close" type="button" (click)="close()" [attr.aria-label]="t().gallery.close"><app-icon name="x" /></button>
    @if (photos().length > 1) {
      <button class="icon-btn nav prev" type="button" (click)="go(-1)" [attr.aria-label]="t().gallery.prev"><app-icon name="chevron-left" class="flip-rtl" /></button>
      <button class="icon-btn nav next" type="button" (click)="go(1)" [attr.aria-label]="t().gallery.next"><app-icon name="chevron-right" class="flip-rtl" /></button>
    }
  `,
  host: { '(document:keydown)': 'key($event)' },
  styles: `
    :host { position: fixed; inset: 0; z-index: 500; display: grid; place-items: center; padding: 64px 72px; animation: fade .25s var(--ease); }
    .backdrop { position: absolute; inset: 0; background: rgb(3 6 12 / .92); backdrop-filter: blur(6px); }
    figure { position: relative; margin: 0; display: grid; gap: 14px; max-width: 100%; max-height: 100%; animation: zoom .35s var(--ease); }
    img { max-width: min(1400px, 100%); max-height: calc(100vh - 170px); object-fit: contain; border-radius: 14px; margin-inline: auto; user-select: none; touch-action: pan-y; }
    figcaption { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; justify-content: center; color: #e8eef7; font-weight: 550; text-align: center; }
    .badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: rgb(34 197 94 / .15); color: #4ade80; font-size: .8rem; --icon-size: 14px; }
    .badge--muted { background: rgb(255 255 255 / .12); color: #cbd5e1; }
    .credit { display: block; flex-basis: 100%; color: rgb(255 255 255 / .65); font-size: .78rem; }
    .credit:hover { color: #fff; text-decoration: underline; }
    .count { color: #8193ab; font-size: .88rem; }
    .icon-btn { position: absolute; background: rgb(255 255 255 / .08); border-color: rgb(255 255 255 / .15); color: #fff; width: 48px; height: 48px; }
    .close { top: 16px; inset-inline-end: 16px; }
    .nav { top: 50%; transform: translateY(-50%); }
    .nav:hover { transform: translateY(-50%) scale(1.06); }
    .prev { inset-inline-start: 16px; }
    .next { inset-inline-end: 16px; }
    @keyframes fade { from { opacity: 0; } }
    @keyframes zoom { from { opacity: 0; transform: scale(.96); } }
    @media (max-width: 640px) { :host { padding: 64px 12px 96px; } .nav { top: auto; bottom: 20px; transform: none; } .nav:hover { transform: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Lightbox implements OnInit, OnDestroy {
  readonly photos = input.required<Photo[]>();
  /** Index of the open photo, or null when closed (two-way: [(index)]) */
  readonly open = model<number | null>(null, { alias: 'index' });

  protected readonly t = inject(I18n).t;
  private readonly doc = inject(DOCUMENT);
  protected readonly src = src;
  protected readonly srcset = srcset;
  protected downX = 0;
  private previousFocus: Element | null = null;

  protected readonly index = computed(() => this.open() ?? 0);
  protected readonly current = computed(() => this.photos()[this.index()]);
  protected readonly caption = computed(() => this.t().gallery.captions[this.current().name] ?? '');

  ngOnInit(): void {
    this.previousFocus = this.doc.activeElement;
    this.doc.body.style.overflow = 'hidden';
    queueMicrotask(() => (this.doc.querySelector('app-lightbox .close') as HTMLElement | null)?.focus());
  }

  ngOnDestroy(): void {
    this.doc.body.style.overflow = '';
    (this.previousFocus as HTMLElement | null)?.focus?.();
  }

  protected close(): void {
    this.open.set(null);
  }

  protected go(step: number): void {
    const n = this.photos().length;
    this.open.set((this.index() + step + n) % n);
  }

  protected swipe(x: number): void {
    const dx = x - this.downX;
    if (Math.abs(dx) > 50) this.go(dx < 0 === (this.doc.documentElement.dir !== 'rtl') ? 1 : -1);
  }

  protected key(e: KeyboardEvent): void {
    const rtl = this.doc.documentElement.dir === 'rtl';
    if (e.key === 'Escape') this.close();
    else if (e.key === 'ArrowRight') this.go(rtl ? -1 : 1);
    else if (e.key === 'ArrowLeft') this.go(rtl ? 1 : -1);
  }
}
