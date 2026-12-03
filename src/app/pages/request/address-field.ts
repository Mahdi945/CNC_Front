import { ChangeDetectionStrategy, Component, computed, inject, input, model } from '@angular/core';
import { I18n } from '../../core/i18n/i18n.service';
import { GOVERNORATES } from '../../core/governorates';
import { Icon } from '../../shared/icon';

/** The address sent to the server: "14 Rue Socrate, Bir El Bey" (no number: "Rue Socrate, Bir El Bey"; Arabic comma in Arabic) */
export function joinAddress(number: string, street: string, town: string): string {
  const parts = [[number.trim(), street.trim()].filter(Boolean).join(' '), town.trim()].filter(Boolean);
  return parts.join(separator(parts.join(' ')));
}

const separator = (text: string) => (/[؀-ۿ]/.test(text) ? '، ' : ', ');

/** Place of the job: governorate (list of the 24), town, street and street number. Plain fields, not checked on a map. */
@Component({
  selector: 'app-address-field',
  imports: [Icon],
  templateUrl: './address-field.html',
  styleUrl: './address-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressField {
  readonly city = model('');
  readonly town = model('');
  readonly street = model('');
  readonly number = model('');
  /** Errors to show, already translated (the page decides when) */
  readonly errors = input<{ city?: string; town?: string; street?: string }>({});

  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly governorates = GOVERNORATES;

  /** The whole address as Mongi Bey will read it, once street and town are given */
  protected readonly preview = computed(() => {
    if (!this.street().trim() || !this.town().trim()) return '';
    const g = GOVERNORATES.find((x) => x.fr === this.city());
    const address = joinAddress(this.number(), this.street(), this.town());
    return [address, g?.[this.i18n.lang()]].filter(Boolean).join(separator(address));
  });

  protected value(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
