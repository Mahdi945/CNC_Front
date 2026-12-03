import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../core/i18n/i18n.service';
import { CONTROLLERS } from '../core/content';
import { Icon } from './icon';
import { Reveal } from './reveal';

/**
 * Strip of the CNC control brands Mongi Bey works on (home and services pages).
 * Names are set in type, not logo files; each one opens the request form with the control filled in.
 */
@Component({
  selector: 'app-controller-strip',
  imports: [RouterLink, Icon, Reveal],
  template: `
    <section class="strip-section" aria-labelledby="ctrl-title">
      <div class="container">
        <div class="head" appReveal revealFrom="blur">
          <p class="eyebrow">{{ t().brands.eyebrow }}</p>
          <h2 class="h3" id="ctrl-title">{{ t().brands.title }}</h2>
          <p class="muted lead-sm">{{ t().brands.lead }}</p>
        </div>
        <ul class="marks" role="list">
          @for (c of controllers; track c.key; let i = $index) {
            <li [appReveal]="i % 6" revealFrom="zoom">
              <a class="mark" [attr.data-b]="c.key" [routerLink]="i18n.link('demande')" [queryParams]="{ controller: c.key }"
                [attr.aria-label]="t().brands.ask.replace('{b}', c.label)">
                <span class="word" dir="ltr">{{ c.key === 'siemens' ? 'SIEMENS' : c.label.toUpperCase() }}</span>
                @if (c.key === 'siemens') { <span class="line" dir="ltr">SINUMERIK</span> }
              </a>
            </li>
          }
        </ul>
        <p class="foot">
          <span><app-icon name="cpu" />{{ t().brands.other }}</span>
          <small class="muted">{{ t().brands.note }}</small>
        </p>
      </div>
    </section>
  `,
  styles: `
    .strip-section { padding-block: clamp(40px, 6vw, 72px); border-block: 1px solid var(--border); background: var(--bg-2); }
    .head { display: grid; justify-items: center; gap: 6px; text-align: center; margin-bottom: 28px; }
    .head .h3 { font-size: clamp(1.3rem, 2.4vw, 1.7rem); }
    .lead-sm { max-width: 620px; margin: 0; }
    .marks { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; margin: 0; padding: 0; list-style: none; }
    .mark { position: relative; display: grid; place-content: center; justify-items: center; gap: 2px; height: 84px; padding: 0 10px;
      border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); color: var(--text-2); overflow: hidden;
      transition: color .2s, border-color .2s, transform .2s var(--ease), box-shadow .2s; }
    .mark::after { content: ''; position: absolute; inset: auto 0 0; height: 3px; background: var(--accent); transform: scaleX(0); transition: transform .25s var(--ease); }
    .mark:hover, .mark:focus-visible { color: var(--text); border-color: var(--border-strong); transform: translateY(-2px); box-shadow: var(--shadow); }
    .mark:hover::after, .mark:focus-visible::after { transform: scaleX(1); }
    .word { font-family: var(--font-display); font-weight: 800; font-size: clamp(1rem, 1.6vw, 1.25rem); letter-spacing: .08em; line-height: 1; white-space: nowrap; }
    .line { font-size: .62rem; font-weight: 700; letter-spacing: .28em; color: var(--muted); }
    /* A little typographic character per brand (not their logos) */
    [data-b='fanuc'] .word { letter-spacing: .16em; }
    [data-b='siemens'] .word { font-weight: 700; letter-spacing: .12em; }
    [data-b='heidenhain'] .word { font-weight: 700; letter-spacing: .03em; font-size: clamp(.92rem, 1.4vw, 1.1rem); }
    [data-b='mitsubishi'] .word { letter-spacing: .05em; font-size: clamp(.92rem, 1.4vw, 1.1rem); }
    [data-b='fagor'] .word { font-style: italic; letter-spacing: .1em; }
    [data-b='num'] .word { font-size: clamp(1.2rem, 2vw, 1.5rem); letter-spacing: .3em; margin-inline-start: .3em; }
    .foot { display: grid; justify-items: center; gap: 6px; margin: 22px 0 0; text-align: center; }
    .foot span { display: inline-flex; align-items: center; gap: 8px; color: var(--text-2); font-weight: 600; --icon-size: 18px; }
    .foot app-icon { color: var(--accent); }
    .foot small { font-size: .78rem; }
    @media (max-width: 900px) { .marks { grid-template-columns: repeat(3, 1fr); } }
    @media (max-width: 420px) { .mark { height: 72px; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ControllerStrip {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly controllers = CONTROLLERS;
}
