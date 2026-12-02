import {
  ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, OnDestroy, afterNextRender, inject, input, signal, viewChild,
} from '@angular/core';
import { I18n } from '../core/i18n/i18n.service';
import { Photo, src, srcset } from '../core/content';
import { Icon } from './icon';
import { Lightbox } from './lightbox';

/**
 * Swipeable photo carousel (scroll-snap). Auto-advances gently, pauses on hover/focus/off-screen,
 * opens the lightbox on click. Works with touch, mouse, keyboard and in right-to-left.
 */
@Component({
  selector: 'app-work-carousel',
  imports: [Icon, Lightbox],
  template: `
    <div class="viewport" (mouseenter)="paused = true" (mouseleave)="paused = false" (focusin)="paused = true" (focusout)="paused = false">
      <ul #track class="track" role="list">
        @for (p of photos(); track p.name; let i = $index) {
          <li class="slide" [class.tall]="p.ratio < 1">
            <button type="button" class="card" (click)="openIndex.set(i)" [attr.aria-label]="t().gallery.open + ' : ' + (t().gallery.captions[p.name] ?? '')">
              <img [src]="src(p, 960)" [srcset]="srcset(p)" sizes="(max-width: 700px) 80vw, 420px"
                [alt]="t().gallery.captions[p.name] ?? ''" loading="lazy" decoding="async" />
              <span class="caption">{{ t().gallery.captions[p.name] }}</span>
              <span class="zoom"><app-icon name="search" /></span>
            </button>
          </li>
        }
      </ul>
    </div>
    <div class="controls">
      <div class="dots" aria-hidden="true">
        @for (p of photos(); track p.name; let i = $index) {
          <span [class.on]="i === active()"></span>
        }
      </div>
      <div class="arrows">
        <button class="icon-btn" type="button" (click)="move(-1)" [attr.aria-label]="t().workSection.prev"><app-icon name="arrow-left" class="flip-rtl" /></button>
        <button class="icon-btn" type="button" (click)="move(1)" [attr.aria-label]="t().workSection.next"><app-icon name="arrow-right" class="flip-rtl" /></button>
      </div>
    </div>
    @if (openIndex() !== null) {
      <app-lightbox [photos]="photos()" [(index)]="openIndex" />
    }
  `,
  styles: `
    :host { display: block; }
    .viewport { overflow: hidden; margin-inline: calc(50% - 50vw); padding-inline: max(20px, calc(50vw - 600px)); }
    .track { display: flex; gap: 20px; margin: 0; padding: 8px 0 20px; list-style: none; overflow-x: auto; scroll-snap-type: x mandatory;
      scroll-padding-inline: max(20px, calc(50vw - 600px)); scrollbar-width: none; overscroll-behavior-x: contain; }
    .track::-webkit-scrollbar { display: none; }
    .slide { flex: 0 0 min(80vw, 520px); scroll-snap-align: start; }
    .slide.tall { flex-basis: min(60vw, 300px); }
    .card { position: relative; display: block; width: 100%; height: clamp(260px, 34vw, 380px); padding: 0; border: 1px solid var(--border);
      border-radius: var(--radius-lg); overflow: hidden; background: var(--surface-2); }
    img { width: 100%; height: 100%; object-fit: cover; transition: transform .8s var(--ease); }
    .card:hover img { transform: scale(1.05); }
    .caption { position: absolute; inset: auto 0 0; padding: 48px 20px 18px; text-align: start; color: #fff; font-weight: 600;
      background: linear-gradient(transparent, rgb(3 7 14 / .85)); }
    .zoom { position: absolute; top: 14px; inset-inline-end: 14px; display: grid; place-items: center; width: 40px; height: 40px;
      border-radius: 50%; background: rgb(3 7 14 / .5); color: #fff; opacity: 0; transform: scale(.8); transition: .3s var(--ease); --icon-size: 18px; }
    .card:hover .zoom, .card:focus-visible .zoom { opacity: 1; transform: none; }
    .controls { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; }
    .dots { display: flex; gap: 6px; }
    .dots span { width: 8px; height: 8px; border-radius: 99px; background: var(--border-strong); transition: width .3s var(--ease), background .3s; }
    .dots span.on { width: 28px; background: var(--accent); }
    .arrows { display: flex; gap: 10px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkCarousel implements OnDestroy {
  readonly photos = input.required<Photo[]>();
  protected readonly t = inject(I18n).t;
  private readonly doc = inject(DOCUMENT);
  private readonly trackEl = viewChild.required<ElementRef<HTMLUListElement>>('track');
  protected readonly src = src;
  protected readonly srcset = srcset;
  protected readonly active = signal(0);
  protected readonly openIndex = signal<number | null>(null);
  protected paused = false;
  private timer?: ReturnType<typeof setInterval>;
  private observer?: IntersectionObserver;
  private visible = false;

  constructor() {
    afterNextRender(() => {
      const el = this.trackEl().nativeElement;
      el.addEventListener('scroll', () => this.updateActive(), { passive: true });
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      this.observer = new IntersectionObserver(([e]) => (this.visible = e.isIntersecting));
      this.observer.observe(el);
      this.timer = setInterval(() => {
        if (!this.visible || this.paused || this.openIndex() !== null || this.doc.hidden) return;
        const atEnd = this.active() >= this.photos().length - 1 || this.isAtEnd(el);
        atEnd ? this.scrollToIndex(0) : this.move(1);
      }, 4500);
    });
  }

  protected move(step: number): void {
    this.scrollToIndex(Math.max(0, Math.min(this.photos().length - 1, this.active() + step)));
  }

  private scrollToIndex(i: number): void {
    const el = this.trackEl().nativeElement;
    const slide = el.children[i] as HTMLElement | undefined;
    if (!slide) return;
    const rtl = this.doc.documentElement.dir === 'rtl';
    const first = el.children[0] as HTMLElement;
    const offset = rtl
      ? -(first.offsetLeft + first.offsetWidth - (slide.offsetLeft + slide.offsetWidth))
      : slide.offsetLeft - first.offsetLeft;
    el.scrollTo({ left: offset, behavior: 'smooth' });
    this.active.set(i);
  }

  private updateActive(): void {
    const el = this.trackEl().nativeElement;
    const box = el.getBoundingClientRect();
    const rtl = this.doc.documentElement.dir === 'rtl';
    let best = 0;
    let bestDist = Infinity;
    Array.from(el.children).forEach((c, i) => {
      const r = (c as HTMLElement).getBoundingClientRect();
      const d = Math.abs(rtl ? box.right - r.right : r.left - box.left);
      if (d < bestDist) [best, bestDist] = [i, d];
    });
    this.active.set(best);
  }

  private isAtEnd(el: HTMLElement): boolean {
    return Math.abs(el.scrollLeft) + el.clientWidth >= el.scrollWidth - 8;
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
    this.observer?.disconnect();
  }
}
