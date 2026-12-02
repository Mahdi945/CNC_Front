import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, inject, input, signal } from '@angular/core';

/** Number that counts up when it scrolls into view. Shows the final value in prerendered HTML. */
@Component({
  selector: 'app-counter',
  template: `{{ value() ?? to() }}{{ suffix() }}`,
  host: { class: 'ltr' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Counter implements OnDestroy {
  readonly to = input.required<number>();
  readonly suffix = input('');
  readonly duration = input(1600);
  protected readonly value = signal<number | null>(null);
  private observer?: IntersectionObserver;
  private frame = 0;

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      this.observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        this.observer?.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / this.duration());
          this.value.set(Math.round(this.to() * (1 - Math.pow(1 - p, 3))));
          if (p < 1) this.frame = requestAnimationFrame(tick);
        };
        this.value.set(0);
        this.frame = requestAnimationFrame(tick);
      }, { threshold: 0.6 });
      this.observer.observe(el);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    if (this.frame) cancelAnimationFrame(this.frame); // frame is only set in the browser
  }
}
