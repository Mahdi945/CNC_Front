import {
  ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, effect, inject, signal, viewChild,
} from '@angular/core';
import { I18n } from '../../core/i18n/i18n.service';
import { ThemeService } from '../../core/theme.service';
import { Icon } from '../../shared/icon';
import type { SceneHandle } from './machine-scene';

/**
 * Hosts the 3D machine. A still image of the same scene is shown immediately (one light request),
 * then three.js is downloaded and the live scene fades in over it once the page is usable:
 * at the visitor's first interaction, or when the browser is idle a few seconds after load.
 */
@Component({
  selector: 'app-machine-viewer',
  imports: [Icon],
  template: `
    <div class="stage" [class.ready]="ready()">
      <div class="poster" aria-hidden="true"></div>
      <canvas #canvas role="img" [attr.aria-label]="t().hero.sceneLabel"></canvas>
      @if (ready() && interactive) {
        <p class="hint"><app-icon name="rotate3d" />{{ t().hero.sceneHint }}</p>
      }
      @if (manual() && !ready()) {
        <button type="button" class="play" (click)="startNow?.()" [disabled]="loading()">
          <app-icon [name]="loading() ? 'loader' : 'rotate3d'" [class.spin]="loading()" />{{ t().hero.play3d }}
        </button>
      }
    </div>
  `,
  styles: `
    :host { display: block; position: relative; }
    .stage { position: relative; width: 100%; height: 100%; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity 1.2s var(--ease); cursor: grab; touch-action: pan-y;
      /* Fade the edges so the scene melts into the page instead of ending on a hard rectangle */
      mask-image: linear-gradient(to right, transparent, #000 9%, #000 91%, transparent), linear-gradient(to bottom, transparent, #000 6%, #000 84%, transparent);
      mask-composite: intersect; }
    canvas:active { cursor: grabbing; }
    .ready canvas { opacity: 1; }
    /* Only the poster of the current theme is downloaded (CSS background) */
    .poster { position: absolute; inset: 0; background: center / auto 100% no-repeat; /* fit the height, like the 3D camera */
      background-image: image-set(url('/images/hero-machine-dark-700.webp') 1x, url('/images/hero-machine-dark-1380.webp') 2x);
      transition: opacity 1.2s var(--ease); animation: poster-in .9s var(--ease) both; }
    :host-context([data-theme='light']) .poster {
      background-image: image-set(url('/images/hero-machine-light-700.webp') 1x, url('/images/hero-machine-light-1380.webp') 2x); }
    @media (max-width: 899px) {
      .poster { background-image: url('/images/hero-machine-dark-700.webp'); }
      :host-context([data-theme='light']) .poster { background-image: url('/images/hero-machine-light-700.webp'); }
    }
    .ready .poster { opacity: 0; }
    @keyframes poster-in { from { opacity: 0; transform: scale(.96); } }
    .hint { position: absolute; bottom: 4%; left: 50%; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 8px;
      padding: 8px 14px; border-radius: 999px; background: var(--glass); border: 1px solid var(--border); color: var(--text-2);
      font-size: .82rem; white-space: nowrap; backdrop-filter: blur(8px); animation: hint 6s 1.5s both; --icon-size: 16px; pointer-events: none; }
    .play { position: absolute; bottom: 6%; left: 50%; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 8px;
      padding: 10px 16px; border-radius: 999px; background: var(--glass); border: 1px solid var(--border-strong); color: var(--text);
      font: inherit; font-size: .88rem; font-weight: 650; white-space: nowrap; backdrop-filter: blur(8px); --icon-size: 18px;
      box-shadow: var(--shadow); animation: play-in .6s .6s var(--ease) both; }
    .play app-icon { color: var(--accent); }
    @keyframes play-in { from { opacity: 0; transform: translate(-50%, 10px); } }
    @keyframes hint { 0% { opacity: 0; transform: translate(-50%, 8px); } 10%, 85% { opacity: 1; transform: translate(-50%, 0); } 100% { opacity: 0; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MachineViewer implements OnDestroy {
  protected readonly t = inject(I18n).t;
  private readonly theme = inject(ThemeService);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  protected readonly ready = signal(false);
  /** Phones: the 3D starts only when the visitor asks for it */
  protected readonly manual = signal(false);
  protected readonly loading = signal(false);
  protected startNow?: () => void;
  protected interactive = false;
  private handle?: SceneHandle;
  private destroyed = false;
  private cleanup?: () => void;

  constructor() {
    afterNextRender(() => {
      const canvas = this.canvas().nativeElement;
      const coarse = matchMedia('(pointer: coarse)').matches;
      this.interactive = !coarse;
      const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const nav = navigator as Navigator & { deviceMemory?: number };
      const quality: 'high' | 'low' =
        coarse || innerWidth < 900 || (navigator.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 ? 'low' : 'high';

      let started = false;
      // Building the scene takes a few heavy moments: never during a scroll, never while the hero is off screen
      let lastScroll = 0;
      const onScroll = () => (lastScroll = performance.now());
      addEventListener('scroll', onScroll, { passive: true });
      let calmTimer: ReturnType<typeof setTimeout> | undefined;
      const whenCalm = (run: () => void) => {
        const r = canvas.getBoundingClientRect();
        const onScreen = r.bottom > 0 && r.top < innerHeight;
        if (onScreen && performance.now() - lastScroll > 700) run();
        else calmTimer = setTimeout(() => whenCalm(run), 400);
      };
      // Not "scroll", and not any mouse move on the page: building the scene while the visitor starts reading
      // or scrolling would make the page stutter. Pointing at the 3D area, a click or a key press shows intent.
      const events = ['pointerdown', 'keydown'] as const;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const start = () => {
        if (started || this.destroyed) return;
        started = true;
        whenCalm(build);
      };
      const build = () => {
        if (this.destroyed) return;
        removeEventListener('scroll', onScroll);
        events.forEach((e) => removeEventListener(e, start));
        canvas.removeEventListener('pointerenter', start);
        clearTimeout(timer);
        if (!this.webglAvailable()) return; // the poster stays
        this.loading.set(true);
        import('./machine-scene')
          .then(({ createMachineScene }) => {
            if (this.destroyed) return;
            this.handle = createMachineScene(canvas, {
              theme: this.theme.theme(),
              reducedMotion,
              quality,
              onReady: () => this.ready.set(true),
            });
          })
          .catch(() => {
            // Download failed (bad connection): keep the poster, and let the phone button try again
            this.loading.set(false);
            started = false;
          });
      };
      this.startNow = start;
      if (coarse && innerWidth < 900) {
        // Phones: keep the page light; the poster is shown with a "see in 3D" button
        this.manual.set(true);
        return;
      }
      // Computers: the page must be usable first; start at the first interaction, or once idle after the load
      events.forEach((e) => addEventListener(e, start, { once: true, passive: true }));
      canvas.addEventListener('pointerenter', start, { once: true, passive: true });
      const afterLoad = () => {
        timer = setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 2000 }) : start()), 6000);
      };
      document.readyState === 'complete' ? afterLoad() : addEventListener('load', afterLoad, { once: true });
      this.cleanup = () => {
        removeEventListener('scroll', onScroll);
        clearTimeout(calmTimer);
        events.forEach((e) => removeEventListener(e, start));
        canvas.removeEventListener('pointerenter', start);
        clearTimeout(timer);
      };
    });

    effect(() => {
      const theme = this.theme.theme();
      this.handle?.setTheme(theme);
    });
  }

  private webglAvailable(): boolean {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.cleanup?.();
    this.handle?.dispose();
  }
}
