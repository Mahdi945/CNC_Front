import { Directive, ElementRef, inject } from '@angular/core';

/** Adds a soft glow that follows the mouse inside the element (pair with the .spotlight class). */
@Directive({
  selector: '[appSpotlight]',
  host: { class: 'spotlight', '(pointermove)': 'move($event)' },
})
export class Spotlight {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  move(e: PointerEvent): void {
    const r = this.el.getBoundingClientRect();
    this.el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    this.el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }
}
