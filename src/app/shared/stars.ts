import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Five stars filled up to value (0–5, decimals allowed: 4.6 fills 4 stars and 60 % of the fifth). */
@Component({
  selector: 'app-stars',
  template: `
    <span class="row back">
      @for (i of five; track i) { <svg viewBox="0 0 24 24"><path [attr.d]="path" /></svg> }
    </span>
    <span class="row front" [style.width.%]="pct()">
      @for (i of five; track i) { <svg viewBox="0 0 24 24"><path [attr.d]="path" /></svg> }
    </span>
  `,
  host: { role: 'img', '[attr.aria-label]': 'label()' },
  styles: `
    :host { position: relative; display: inline-flex; --star: var(--star-size, 18px); line-height: 0; }
    .row { display: inline-flex; gap: 2px; white-space: nowrap; }
    .front { position: absolute; inset-block: 0; inset-inline-start: 0; overflow: hidden; }
    svg { width: var(--star); height: var(--star); flex: none; }
    .back path { fill: var(--border-strong); }
    .front path { fill: #f5a524; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stars {
  readonly value = input(0);
  /** Text read by screen readers, e.g. "4 étoiles sur 5" */
  readonly label = input('');
  protected readonly five = [1, 2, 3, 4, 5];
  protected readonly path = 'M12 2.6l2.85 6.05 6.6.8-4.87 4.56 1.27 6.54L12 17.3l-5.85 3.25 1.27-6.54L2.55 9.45l6.6-.8z';
  protected readonly pct = computed(() => (Math.max(0, Math.min(5, this.value())) / 5) * 100);
}
