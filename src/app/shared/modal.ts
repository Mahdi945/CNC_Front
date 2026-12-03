import { ChangeDetectionStrategy, Component, ElementRef, PLATFORM_ID, effect, inject, input, output, viewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Icon } from './icon';

export type ModalTone = 'success' | 'error' | 'danger' | 'loading';

let nextId = 0;

/**
 * Message in a window over the page (native <dialog>: focus stays inside, Escape closes, focus returns afterwards).
 * <app-modal [open]="x()" tone="error" title="…" (closed)="x.set(false)"> text <div actions> buttons </div> </app-modal>
 * A "loading" modal cannot be closed by the visitor.
 */
@Component({
  selector: 'app-modal',
  imports: [Icon],
  template: `
    <dialog #dlg class="modal" [attr.data-tone]="tone()" [attr.aria-labelledby]="id" [attr.aria-busy]="tone() === 'loading'"
      (cancel)="onCancel($event)" (click)="onClick($event)" (close)="closed.emit()">
      <div class="box">
        <div class="badge" aria-hidden="true">
          @switch (tone()) {
            @case ('success') {
              <svg viewBox="0 0 52 52"><circle class="ring" cx="26" cy="26" r="23" /><path class="tick" d="M15 27l7.5 7.5L37.5 19" /></svg>
            }
            @case ('loading') { <span class="spinner"></span> }
            @case ('danger') { <app-icon name="trash" /> }
            @default { <app-icon name="alert" /> }
          }
        </div>
        <h2 class="title" [id]="id">{{ title() }}</h2>
        <div class="body"><ng-content /></div>
        <div class="actions"><ng-content select="[actions]" /></div>
      </div>
    </dialog>
  `,
  styles: `
    .modal { width: min(460px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); padding: 0; border: 1px solid var(--border-strong);
      border-radius: var(--radius-lg); background: var(--surface); color: var(--text); box-shadow: 0 30px 80px -20px rgb(0 0 0 / .6);
      overflow: auto; }
    .modal[open] { animation: pop .35s var(--ease); }
    /* The window itself gets the focus when it has no button (sending): no outline around the whole box */
    .modal:focus-visible { outline: none; }
    .modal::backdrop { background: rgb(3 8 16 / .62); backdrop-filter: blur(4px); }
    .modal[open]::backdrop { animation: fade .25s ease; }
    @keyframes pop { from { opacity: 0; transform: translateY(14px) scale(.96); } }
    @keyframes fade { from { opacity: 0; } }

    .box { display: grid; justify-items: center; gap: 12px; padding: 30px 26px 24px; text-align: center; }
    .badge { display: grid; place-items: center; width: 68px; height: 68px; border-radius: 50%; --icon-size: 32px; margin-bottom: 4px; }
    [data-tone='success'] .badge { background: color-mix(in srgb, var(--success) 15%, transparent); color: var(--success); }
    [data-tone='error'] .badge, [data-tone='danger'] .badge { background: color-mix(in srgb, var(--danger) 14%, transparent); color: var(--danger); }
    [data-tone='loading'] .badge { background: var(--accent-soft); }

    /* Tick that draws itself */
    svg { width: 46px; height: 46px; fill: none; stroke: currentColor; stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; }
    .ring { stroke-dasharray: 145; stroke-dashoffset: 145; animation: draw .6s var(--ease) .1s forwards; opacity: .45; }
    .tick { stroke-dasharray: 36; stroke-dashoffset: 36; animation: draw .45s var(--ease) .5s forwards; }
    @keyframes draw { to { stroke-dashoffset: 0; } }

    .spinner { width: 38px; height: 38px; border-radius: 50%; border: 4px solid color-mix(in srgb, var(--accent) 25%, transparent);
      border-top-color: var(--accent); animation: turn .8s linear infinite; }
    @keyframes turn { to { transform: rotate(360deg); } }

    .title { margin: 0; font-family: var(--font-display); font-size: 1.35rem; line-height: 1.25; }
    .body { display: grid; gap: 12px; width: 100%; color: var(--text-2); }
    .body:empty { display: none; }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; width: 100%; margin-top: 8px; }
    .actions:empty { display: none; }

    @media (prefers-reduced-motion: reduce) {
      .modal[open], .modal[open]::backdrop { animation: none; }
      .ring, .tick { animation: none; stroke-dashoffset: 0; }
      .spinner { animation-duration: 2s; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Modal {
  readonly open = input(false);
  readonly tone = input<ModalTone>('error');
  readonly title = input('');
  /** Emitted whenever the window closes (Escape, click outside, or open set to false) */
  readonly closed = output<void>();

  protected readonly id = `modal-${nextId++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    effect(() => {
      const open = this.open();
      const dlg = this.dialog().nativeElement;
      if (!browser) return;
      if (open && !dlg.open) dlg.showModal();
      else if (!open && dlg.open) dlg.close();
    });
  }

  /** Escape: closes, except while something is loading */
  protected onCancel(e: Event): void {
    if (this.tone() === 'loading') e.preventDefault();
  }

  /** A click on the dark background (outside the box) closes the window */
  protected onClick(e: MouseEvent): void {
    if (e.target === this.dialog().nativeElement && this.tone() !== 'loading') this.dialog().nativeElement.close();
  }
}
