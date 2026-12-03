import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, model, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { I18n } from '../../core/i18n/i18n.service';
import { Api, PhotonResponse } from '../../core/api.service';
import { GOVERNORATES, governorateKey } from '../../core/governorates';
import { Icon } from '../../shared/icon';

/** An address found on OpenStreetMap: its point is sent with the request (map and route for the workshop). */
export interface CheckedAddress {
  lat: number;
  lng: number;
  label: string;
}

interface Suggestion extends CheckedAddress {
  main: string;
  detail: string;
  /** A street (a house number typed by the customer is kept when they pick it) */
  street: boolean;
}

/** Wait this long after the last key before asking for suggestions */
const TYPING_PAUSE_MS = 350;
const MIN_CHARS = 3;
const MAX_SUGGESTIONS = 6;
/** A house number at the start of the address: "14 ", "14b ", "14, " */
const HOUSE_NUMBER = /^(\d+[a-zA-Z]?)[\s,]+/;

/**
 * Governorate (list of the 24) and address of the factory. While the customer types, the address is looked up in
 * that governorate; picking a suggestion makes it "checked". An address that cannot be found must be confirmed by
 * the customer instead; an address that only exists in another governorate is pointed out.
 */
@Component({
  selector: 'app-address-field',
  imports: [Icon],
  templateUrl: './address-field.html',
  styleUrl: './address-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressField {
  readonly city = model('');
  readonly address = model('');
  readonly checked = model<CheckedAddress | null>(null);
  readonly confirmed = model(false);
  /** Errors to show, already translated (the page decides when) */
  readonly errors = input<{ city?: string; address?: string; place?: string }>({});

  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  private readonly api = inject(Api);
  protected readonly governorates = GOVERNORATES;

  protected readonly suggestions = signal<Suggestion[]>([]);
  protected readonly open = signal(false);
  protected readonly active = signal(-1);
  protected readonly searching = signal(false);
  /** The text that was last looked up, and what was found */
  private readonly looked = signal<{ text: string; inGov: number; otherGov: string } | null>(null);
  /** The customer left the address field at least once */
  protected readonly left = signal(false);

  protected readonly govLabel = (fr: string) => {
    const g = GOVERNORATES.find((x) => x.fr === fr);
    return g ? g[this.i18n.lang()] : fr;
  };
  /** The address exists only in another governorate */
  protected readonly otherGov = computed(() => {
    const l = this.looked();
    return l && l.text === this.address().trim() && !l.inGov && l.otherGov ? l.otherGov : '';
  });
  /**
   * Address typed but not picked: ask the customer to confirm it, once the search found nothing in the governorate,
   * or once they left the field without picking (not while the suggestions are open).
   */
  protected readonly needsConfirm = computed(() => {
    const text = this.address().trim();
    if (this.checked() || text.length < 5 || this.searching()) return false;
    const l = this.looked();
    return (l?.text === text && l.inGov === 0) || (this.left() && !this.open());
  });

  private timer?: ReturnType<typeof setTimeout>;
  private request?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      this.request?.unsubscribe();
    });
  }

  protected onGovernorate(value: string): void {
    this.city.set(value);
    this.checked.set(null);
    this.confirmed.set(false);
    this.looked.set(null);
    if (this.address().trim().length >= MIN_CHARS) this.lookup(true);
  }

  protected onType(value: string): void {
    this.address.set(value);
    this.checked.set(null);
    this.confirmed.set(false);
    clearTimeout(this.timer);
    if (value.trim().length < MIN_CHARS || !this.city()) {
      this.request?.unsubscribe();
      this.suggestions.set([]);
      this.open.set(false);
      this.searching.set(false);
      return;
    }
    this.searching.set(true);
    this.timer = setTimeout(() => this.lookup(true), TYPING_PAUSE_MS);
  }

  /** Looks the typed address up in the chosen governorate */
  private lookup(show: boolean): void {
    const text = this.address().trim();
    const gov = this.city();
    const near = GOVERNORATES.find((g) => g.fr === gov);
    if (text.length < MIN_CHARS || !near) return;
    this.request?.unsubscribe();
    this.searching.set(true);
    // Search without the house number ("14 rue sokrat" would rank "Rue du 14 Janvier" first); it is put back on pick
    const street = text.replace(HOUSE_NUMBER, '');
    const query = street.length >= MIN_CHARS ? street : text;
    // The governorate is not added to the text (its name would outweigh the street's): results near its main town come
    // first, then only those inside it are kept. Photon names governorates in French ("Gouvernorat Béja"): ask in French.
    this.request = this.api.suggestAddresses(query, 'fr', near).subscribe({
      next: (res) => {
        const { inGov, others } = this.sort(res, gov);
        this.suggestions.set(inGov.slice(0, MAX_SUGGESTIONS));
        this.active.set(-1);
        this.open.set(show && inGov.length > 0 && this.address().trim() === text);
        this.looked.set({ text, inGov: inGov.length, otherGov: others[0] ?? '' });
        this.searching.set(false);
      },
      error: () => {
        // Search not available: the customer confirms the address instead
        this.suggestions.set([]);
        this.open.set(false);
        this.looked.set({ text, inGov: 0, otherGov: '' });
        this.searching.set(false);
      },
    });
  }

  /** Splits the results into the chosen governorate and the others (most frequent first) */
  private sort(res: PhotonResponse, gov: string): { inGov: Suggestion[]; others: string[] } {
    const wanted = governorateKey(gov);
    const inGov: Suggestion[] = [];
    const seen = new Set<string>();
    const others = new Map<string, number>();
    for (const f of res.features ?? []) {
      const p = f.properties;
      if (p.countrycode && p.countrycode !== 'TN') continue;
      const key = p.state ? governorateKey(p.state) : '';
      if (!key) continue;
      if (key !== wanted) {
        const name = GOVERNORATES.find((g) => governorateKey(g.fr) === key)?.fr;
        if (name) others.set(name, (others.get(name) ?? 0) + 1);
        continue;
      }
      const main = [p.housenumber, p.name ?? p.street].filter(Boolean).join(' ');
      if (!main) continue;
      const place = [p.district, p.city, p.county].filter((x, i, a) => x && x !== main && a.indexOf(x) === i);
      const detail = place.join(', ');
      const label = [main, detail, gov].filter(Boolean).join(', ');
      if (seen.has(label)) continue;
      seen.add(label);
      const [lng, lat] = f.geometry.coordinates;
      inGov.push({ lat, lng, label, main, detail, street: p.osm_key === 'highway' && !p.housenumber });
    }
    return { inGov, others: [...others.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n) };
  }

  protected pick(s: Suggestion): void {
    // Keep the house number the customer typed ("14 rue sokrat" + "Rue Socrate" -> "14 Rue Socrate, …")
    const number = this.address().trim().match(HOUSE_NUMBER)?.[1];
    const main = s.street && number ? `${number} ${s.main}` : s.main;
    const text = [main, s.detail].filter(Boolean).join(', ');
    this.address.set(text);
    this.checked.set({ lat: s.lat, lng: s.lng, label: [main, s.detail, this.city()].filter(Boolean).join(', ') });
    this.confirmed.set(false);
    this.open.set(false);
    this.suggestions.set([]);
    this.looked.set({ text, inGov: 1, otherGov: '' });
  }

  protected onKey(e: KeyboardEvent): void {
    const list = this.suggestions();
    if (!this.open() || !list.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.active.update((i) => (i + 1) % list.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.active.update((i) => (i <= 0 ? list.length - 1 : i - 1));
    } else if (e.key === 'Enter' && this.active() >= 0) {
      e.preventDefault();
      this.pick(list[this.active()]);
    } else if (e.key === 'Escape') {
      this.open.set(false);
    }
  }

  protected onLeave(): void {
    this.left.set(true);
    this.open.set(false);
    // Typed quickly and left: look it up now so the customer sees whether it was found
    const text = this.address().trim();
    if (!this.checked() && text.length >= MIN_CHARS && this.looked()?.text !== text) {
      clearTimeout(this.timer);
      this.lookup(false);
    }
  }

  protected onFocus(): void {
    if (this.suggestions().length && !this.checked()) this.open.set(true);
  }

  protected value(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
