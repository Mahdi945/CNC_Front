import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** CNC Service logo: spindle in a circle + name. Colours follow the theme. */
@Component({
  selector: 'app-logo',
  template: `
    <svg class="mark" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="34" r="22" fill="none" stroke="currentColor" stroke-width="3.5" />
      <path d="M25 6h14v14H25z" fill="currentColor" />
      <rect x="22" y="20" width="20" height="5" rx="1.5" fill="var(--accent)" />
      <path d="M25 25h14l-3 8h-8z" fill="currentColor" />
      <rect x="29.5" y="33" width="5" height="6" fill="currentColor" />
      <path class="bit" d="M31 39h2v7l-1 3-1-3z" fill="currentColor" />
      <circle class="spark s1" cx="37" cy="50" r="1.6" fill="var(--accent)" />
      <circle class="spark s2" cx="27" cy="51" r="1.2" fill="#ffb347" />
    </svg>
    @if (!compact()) {
      <span class="words">
        <span class="name">CNC <span>Service</span></span>
        <span class="owner">Mongi Bey</span>
      </span>
    }
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 12px; color: var(--text); }
    .mark { width: 44px; height: 44px; flex: none; }
    .words { display: grid; line-height: 1.05; }
    .name { font-family: var(--font-display); font-weight: 700; font-size: 1.22rem; letter-spacing: -0.01em; }
    .name span { color: var(--accent); }
    .owner { font-size: 0.74rem; color: var(--muted); letter-spacing: 0.08em; text-transform: uppercase; margin-top: 3px; direction: ltr; text-align: start; }
    /* Very small phones (320-380 px): everything must fit next to the header buttons */
    @media (max-width: 380px) { :host { gap: 8px; } .mark { width: 36px; height: 36px; } .name { font-size: 1.05rem; } .owner { font-size: 0.68rem; } }
    .spark { animation: spark 1.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .s2 { animation-delay: 0.5s; }
    :host:hover .mark .bit { animation: jitter 0.15s linear infinite; }
    @keyframes spark { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.3; transform: scale(0.5); } }
    @keyframes jitter { 50% { transform: translateY(0.4px); } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo {
  readonly compact = input(false);
}
