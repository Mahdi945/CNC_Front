import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { Icon, IconName } from '../shared/icon';

export interface FilterOption {
  value: string;
  label: string;
  icon?: IconName;
  /** Colour of the icon: danger, warning, electric or accent */
  tone?: string;
}

let nextId = 0;

/**
 * A filter drop-down in the style of the admin (a native <select> list cannot be styled):
 * icons and colours per option, a ✓ on the chosen one, an orange button with ✕ while a filter is on.
 * Keyboard: ↑ ↓ Home End to move, Enter or Space to choose, Escape to close (listbox pattern).
 */
@Component({
  selector: 'app-filter-select',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fsel', '[class.is-open]': 'open()', '(document:pointerdown)': 'outside($event)' },
  template: `
    <button #trigger type="button" class="trigger" [class.on]="!!value()" aria-haspopup="listbox"
      [attr.aria-expanded]="open()" [attr.aria-controls]="id + '-list'" (click)="toggle()" (keydown)="onTriggerKey($event)">
      <app-icon class="lead" [name]="current()?.icon ?? icon()" [attr.data-tone]="current()?.tone" />
      <span class="txt">
        <span class="lbl">{{ label() }}</span>
        <span class="val">{{ current()?.label ?? allLabel() }}</span>
      </span>
      @if (!value()) { <app-icon class="chev" name="chevron-down" /> }
    </button>
    @if (value()) {
      <button type="button" class="clear" (click)="pick('')" [attr.aria-label]="'Retirer le filtre ' + label()" title="Retirer le filtre">
        <app-icon name="x" />
      </button>
    }
    @if (open()) {
      <ul #list class="menu" role="listbox" tabindex="-1" [id]="id + '-list'" [attr.aria-label]="label()"
        [attr.aria-activedescendant]="id + '-o' + active()" (keydown)="onListKey($event)">
        @for (o of all(); track o.value; let i = $index) {
          <li role="option" [id]="id + '-o' + i" [attr.aria-selected]="o.value === value()" [class.active]="i === active()"
            [class.sel]="o.value === value()" (click)="pick(o.value)" (pointermove)="active.set(i)">
            <app-icon [name]="o.icon ?? icon()" [attr.data-tone]="o.tone" />
            <span>{{ o.label }}</span>
            @if (o.value === value()) { <app-icon class="tick" name="check" /> }
          </li>
          @if (i === 0) { <li class="sep" role="presentation"></li> }
        }
      </ul>
    }
  `,
  styles: `
    :host { position: relative; display: block; min-width: 0; }
    .trigger {
      display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 4px 12px;
      border: 1px solid var(--border-strong); border-radius: 12px; background: var(--surface); color: var(--text);
      text-align: start; cursor: pointer; transition: border-color .15s, background-color .15s, box-shadow .15s;
    }
    .trigger:hover { border-color: var(--muted); }
    .trigger:focus-visible, :host(.is-open) .trigger { outline: none; border-color: var(--accent); box-shadow: 0 0 0 4px var(--accent-soft); }
    .trigger.on { border-color: var(--accent); background: var(--accent-soft); padding-inline-end: 44px; }
    .trigger app-icon { display: inline-flex; align-self: center; }
    .lead { flex: none; color: var(--muted); --icon-size: 18px; }
    .txt { display: grid; min-width: 0; flex: 1; line-height: 1.2; }
    .lbl { font-size: .7rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
    .val { font-size: .92rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .chev { flex: none; color: var(--muted); --icon-size: 16px; transition: rotate .2s; }
    :host(.is-open) .chev { rotate: 180deg; }
    .clear {
      position: absolute; top: 50%; inset-inline-end: 8px; translate: 0 -50%; display: grid; place-items: center;
      width: 28px; height: 28px; border: 0; border-radius: 8px; background: transparent; color: var(--accent); cursor: pointer; --icon-size: 16px;
    }
    .clear:hover { background: color-mix(in srgb, var(--accent) 18%, transparent); }
    .menu {
      position: absolute; z-index: 30; top: calc(100% + 6px); inset-inline-end: 0; min-width: 100%; width: max-content;
      max-width: min(320px, calc(100vw - 32px)); max-height: min(460px, 65vh); overflow-y: auto; margin: 0; padding: 6px; list-style: none;
      border: 1px solid var(--border); border-radius: 14px; background: var(--surface);
      box-shadow: 0 18px 40px -12px rgb(0 0 0 / .28); outline: none; animation: drop .14s var(--ease, ease-out);
    }
    @keyframes drop { from { opacity: 0; translate: 0 -4px; } }
    li[role='option'] {
      display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 10px;
      font-size: .92rem; cursor: pointer; --icon-size: 17px;
    }
    li[role='option'] > app-icon:first-child { color: var(--muted); }
    li.active { background: var(--surface-2); }
    li.sel { font-weight: 650; }
    .tick { flex: none; margin-inline-start: auto; color: var(--accent); }
    li[role='option'] > span { flex: 1; padding-inline-end: 12px; }
    .sep { height: 1px; margin: 4px 6px; background: var(--border); }
    [data-tone='danger'] { color: var(--danger) !important; }
    [data-tone='warning'] { color: var(--warning) !important; }
    [data-tone='electric'] { color: var(--electric) !important; }
    [data-tone='accent'] { color: var(--accent) !important; }
    @media (prefers-reduced-motion: reduce) { .menu { animation: none; } .chev { transition: none; } }
  `,
})
export class FilterSelect {
  /** Name of the filter, shown above the value ("Urgence") */
  readonly label = input.required<string>();
  /** Text of the "no filter" choice ("Toutes") */
  readonly allLabel = input.required<string>();
  /** Icon when no filter is chosen */
  readonly icon = input<IconName>('filter');
  readonly options = input.required<FilterOption[]>();
  /** Chosen value ('' = all) */
  readonly value = input('');
  readonly changed = output<string>();

  protected readonly id = `fsel-${nextId++}`;
  protected readonly open = signal(false);
  protected readonly active = signal(0);
  protected readonly all = computed<FilterOption[]>(() => [{ value: '', label: this.allLabel(), icon: this.icon() }, ...this.options()]);
  protected readonly current = computed(() => this.options().find((o) => o.value === this.value()) ?? null);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected toggle(): void {
    if (this.open()) this.close(true);
    else this.show();
  }

  private show(): void {
    this.active.set(Math.max(0, this.all().findIndex((o) => o.value === this.value())));
    this.open.set(true);
    // The list takes the keyboard once it is drawn
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('.menu')?.focus());
  }

  private close(focusTrigger: boolean): void {
    this.open.set(false);
    if (focusTrigger) this.host.nativeElement.querySelector<HTMLElement>('.trigger')?.focus();
  }

  protected pick(value: string): void {
    this.close(true);
    if (value !== this.value()) this.changed.emit(value);
  }

  protected onTriggerKey(e: KeyboardEvent): void {
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      this.show();
    } else if (e.key === 'Escape' && this.open()) {
      // Pressed before the list had the focus
      e.preventDefault();
      this.close(true);
    }
  }

  protected onListKey(e: KeyboardEvent): void {
    const last = this.all().length - 1;
    const moves: Record<string, () => number> = {
      ArrowDown: () => Math.min(last, this.active() + 1),
      ArrowUp: () => Math.max(0, this.active() - 1),
      Home: () => 0,
      End: () => last,
    };
    if (moves[e.key]) {
      e.preventDefault();
      this.active.set(moves[e.key]());
      this.host.nativeElement.querySelector(`#${this.id}-o${this.active()}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.pick(this.all()[this.active()].value);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.close(true);
    } else if (e.key === 'Tab') {
      this.close(false);
    }
  }

  protected outside(e: PointerEvent): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.close(false);
  }
}
