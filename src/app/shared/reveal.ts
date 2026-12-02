import { Directive, ElementRef, PLATFORM_ID, afterNextRender, inject, input, OnDestroy } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/**
 * Fades/slides an element in when it scrolls into view: <section appReveal> or appReveal="2" for a delay step.
 * Content stays visible without JavaScript and for people who prefer reduced motion.
 */
@Directive({ selector: '[appReveal]', host: { class: 'reveal' } })
export class Reveal implements OnDestroy {
  readonly appReveal = input<string | number>('');
  private observer?: IntersectionObserver;

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    afterNextRender(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
      const delay = Number(this.appReveal()) || 0;
      if (delay) el.style.setProperty('--reveal-delay', `${delay * 90}ms`);
      // Elements already on screen at load are not hidden (no flash)
      const rect = el.getBoundingClientRect();
      if (rect.top < innerHeight * 0.92) return;
      el.classList.add('reveal--hidden');
      this.observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            el.classList.remove('reveal--hidden');
            this.observer?.disconnect();
          }
        },
        { rootMargin: '0px 0px -8% 0px' },
      );
      this.observer.observe(el);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
