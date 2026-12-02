import {
  ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, effect, inject, signal, viewChild,
} from '@angular/core';
import { I18n } from '../../core/i18n/i18n.service';
import { ThemeService } from '../../core/theme.service';
import { Icon } from '../../shared/icon';
import type { SceneHandle } from './machine-scene';

/** Hosts the 3D machine. three.js is downloaded only in the browser, after the page is shown. */
@Component({
  selector: 'app-machine-viewer',
  imports: [Icon],
  template: `
    <div class="stage" [class.ready]="ready()">
      <div class="placeholder" aria-hidden="true">
        <div class="ring"></div>
        <div class="ring r2"></div>
      </div>
      <canvas #canvas role="img" [attr.aria-label]="t().hero.sceneLabel"></canvas>
      @if (ready() && interactive) {
        <p class="hint"><app-icon name="rotate3d" />{{ t().hero.sceneHint }}</p>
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
    .placeholder { position: absolute; inset: 0; display: grid; place-items: center; transition: opacity .8s; }
    .ready .placeholder { opacity: 0; }
    .ring { position: absolute; width: 46%; aspect-ratio: 1; border-radius: 50%; border: 2px dashed var(--border-strong); animation: spin 18s linear infinite; }
    .r2 { width: 30%; border-style: solid; border-color: var(--accent-soft); animation-direction: reverse; animation-duration: 9s; }
    .hint { position: absolute; bottom: 4%; left: 50%; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 8px;
      padding: 8px 14px; border-radius: 999px; background: var(--glass); border: 1px solid var(--border); color: var(--text-2);
      font-size: .82rem; white-space: nowrap; backdrop-filter: blur(8px); animation: hint 6s 1.5s both; --icon-size: 16px; pointer-events: none; }
    @keyframes hint { 0% { opacity: 0; transform: translate(-50%, 8px); } 10%, 85% { opacity: 1; transform: translate(-50%, 0); } 100% { opacity: 0; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MachineViewer implements OnDestroy {
  protected readonly t = inject(I18n).t;
  private readonly theme = inject(ThemeService);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  protected readonly ready = signal(false);
  protected interactive = false;
  private handle?: SceneHandle;
  private destroyed = false;

  constructor() {
    afterNextRender(() => {
      const canvas = this.canvas().nativeElement;
      if (!this.webglAvailable()) return;
      this.interactive = !matchMedia('(pointer: coarse)').matches;
      const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const start = () =>
        import('./machine-scene').then(({ createMachineScene }) => {
          if (this.destroyed) return;
          this.handle = createMachineScene(canvas, {
            theme: this.theme.theme(),
            reducedMotion,
            onReady: () => this.ready.set(true),
          });
        });
      // Let the text paint first (good for speed scores), then load the 3D
      'requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 300);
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
    this.handle?.dispose();
  }
}
