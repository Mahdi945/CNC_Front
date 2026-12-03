import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** CNC Service logo: spindle in a circle + name. Colours follow the theme. */
@Component({
  selector: 'app-logo',
  template: `
    <svg class="mark" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="34" r="22" fill="none" stroke="currentColor" stroke-width="3.5" />
      <!-- accent ring that draws itself around the logo on hover -->
      <circle class="trace" cx="32" cy="34" r="22" fill="none" stroke="var(--accent)" stroke-width="3.5" stroke-linecap="round"
        pathLength="100" transform="rotate(-90 32 34)" />
      <g class="spindle">
        <path d="M25 6h14v14H25z" fill="currentColor" />
        <rect class="band" x="22" y="20" width="20" height="5" rx="1.5" fill="var(--accent)" />
        <path d="M25 25h14l-3 8h-8z" fill="currentColor" />
        <rect x="29.5" y="33" width="5" height="6" fill="currentColor" />
        <path class="bit" d="M31 39h2v7l-1 3-1-3z" fill="currentColor" />
      </g>
      <circle class="spark s1" cx="37" cy="50" r="1.6" fill="var(--accent)" />
      <circle class="spark s2" cx="27" cy="51" r="1.2" fill="#ffb347" />
      <!-- chips thrown by the bit on hover -->
      <g class="chips">
        <circle class="chip c1" cx="32" cy="52" r="1.3" fill="var(--accent)" />
        <circle class="chip c2" cx="32" cy="52" r="1" fill="#ffb347" />
        <circle class="chip c3" cx="32" cy="52" r="1.1" fill="var(--accent)" />
        <circle class="chip c4" cx="32" cy="52" r=".9" fill="#ffd08a" />
      </g>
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
    @keyframes spark { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.3; transform: scale(0.5); } }

    /* ---- Hover: the spindle plunges, the bit spins and throws chips, the ring traces itself in orange ---- */
    .mark { overflow: visible; transition: transform .6s cubic-bezier(.34, 1.56, .64, 1); }
    .spindle { transition: transform .55s cubic-bezier(.34, 1.56, .64, 1); }
    .band { transition: fill .3s; }
    .bit { transform-box: fill-box; transform-origin: center; }
    .trace { stroke-dasharray: 100; stroke-dashoffset: 100; opacity: 0; transition: stroke-dashoffset .8s cubic-bezier(.65, 0, .35, 1), opacity .3s; }
    .chip { opacity: 0; transform-box: fill-box; transform-origin: center; }
    .words .name span, .owner { transition: letter-spacing .5s var(--ease), color .3s; }
    .name span { background: linear-gradient(100deg, var(--accent) 0 40%, #ffd08a 50%, var(--accent) 60% 100%) 100% 0 / 260% 100%;
      -webkit-background-clip: text; background-clip: text; color: transparent; transition: background-position .9s var(--ease); }

    :host:hover .mark, :host-context(a:focus-visible) .mark { transform: rotate(-8deg) scale(1.06); }
    :host:hover .spindle, :host-context(a:focus-visible) .spindle { transform: translateY(3.5px); }
    :host:hover .band, :host-context(a:focus-visible) .band { fill: #ffb347; }
    :host:hover .bit, :host-context(a:focus-visible) .bit { animation: spin .16s linear infinite; }
    :host:hover .trace, :host-context(a:focus-visible) .trace { stroke-dashoffset: 0; opacity: 1; }
    :host:hover .spark, :host-context(a:focus-visible) .spark { animation-duration: .5s; }
    :host:hover .chip, :host-context(a:focus-visible) .chip { animation: chip .9s cubic-bezier(.2, .7, .4, 1) var(--d, 0s) infinite; }
    .c1 { --dx: -11px; --dy: 3px; }
    .c2 { --dx: 10px; --dy: 4px; --d: .22s; }
    .c3 { --dx: -7px; --dy: 8px; --d: .45s; }
    .c4 { --dx: 8px; --dy: 9px; --d: .67s; }
    :host:hover .name span, :host-context(a:focus-visible) .name span { background-position: 0 0; }
    :host:hover .owner, :host-context(a:focus-visible) .owner { letter-spacing: 0.14em; color: var(--text-2); }

    @keyframes spin { 50% { transform: scaleX(.35); } }
    @keyframes chip {
      0% { opacity: 0; transform: translate(0, 0) scale(1); }
      15% { opacity: 1; }
      100% { opacity: 0; transform: translate(var(--dx, 0), var(--dy, 0)) scale(.4); }
    }

    @media (prefers-reduced-motion: reduce) {
      .mark, .spindle, .trace, .name span, .owner { transition: none; }
      :host:hover .bit, :host:hover .chip, .spark { animation: none; }
      :host:hover .mark { transform: none; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo {
  readonly compact = input(false);
}
