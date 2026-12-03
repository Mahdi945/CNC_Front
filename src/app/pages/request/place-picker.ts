import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, computed, effect, inject, input,
  model, signal, untracked, viewChild,
} from '@angular/core';
import type * as Leaflet from 'leaflet';
import { firstValueFrom } from 'rxjs';
import { I18n } from '../../core/i18n/i18n.service';
import { Api, GeocodeResult } from '../../core/api.service';
import type { Dict } from '../../core/i18n/fr';
import { Icon } from '../../shared/icon';
import { Point, accuracyLabel, distanceKm, inTunisia, isLocationText, isMapsUrl, mapsOpenUrl, parsePoint } from '../../shared/geo';

/** How the customer found the point: phone GPS, Google Maps link, address search, or placed by hand. */
export type PlaceSource = 'gps' | 'link' | 'search' | 'pin';
export interface Place extends Point {
  source: PlaceSource;
  /** Metres (GPS only) */
  accuracy: number | null;
}

type PlaceText = Dict['request']['place'];
type Msg = { key: keyof PlaceText; tone: 'info' | 'ok' | 'warn' | 'error'; vars?: Record<string, string> };

const TUNISIA: Point = { lat: 34.2, lng: 9.6 };
/** A GPS position less precise than this must be moved by hand before it can be confirmed */
const ROUGH_GPS = 150;
/** A pin further than this from the typed city is refused (wrong city or wrong pin) */
const MAX_KM_FROM_CITY = 50;
/** Nominatim allows one search per second */
const NOMINATIM_GAP_MS = 1100;

const PIN_SVG =
  '<svg viewBox="0 0 34 44" width="34" height="44" aria-hidden="true"><path d="M17 43C17 43 3 27.5 3 17a14 14 0 1 1 28 0c0 10.5-14 26-14 26z" fill="#ea7410" stroke="#7c2d12" stroke-width="2"/><circle cx="17" cy="17" r="5.5" fill="#fff"/></svg>';

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Where the machine is: city + address typed by the customer, and a pin they must place and confirm on an
 * OpenStreetMap map (found from the address, the phone's GPS or a Google Maps link, or placed by hand).
 * The pin must be in Tunisia and near the typed city.
 */
@Component({
  selector: 'app-place-picker',
  imports: [Icon],
  templateUrl: './place-picker.html',
  styleUrls: ['../../../../node_modules/leaflet/dist/leaflet.css', './place-picker.css'],
  // Leaflet builds its own elements: its styles and ours must not be scoped to this template
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlacePicker {
  readonly city = model('');
  readonly address = model('');
  readonly mapsLink = model('');
  readonly place = model<Place | null>(null);
  readonly confirmed = model(false);
  /** Errors to show, already translated (the page decides when) */
  readonly errors = input<{ city?: string; address?: string; mapsLink?: string; place?: string }>({});

  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  private readonly api = inject(Api);
  private readonly mapEl = viewChild.required<ElementRef<HTMLElement>>('map');

  protected readonly busy = signal<'' | 'search' | 'gps' | 'link'>('');
  protected readonly message = signal<Msg | null>(null);
  protected readonly mapReady = signal(false);
  protected readonly linkTouched = signal(false);
  /** The typed city found on the map */
  private readonly cityPoint = signal<{ key: string; point: Point | null } | null>(null);

  /** What stops the pin from being confirmed */
  protected readonly problem = computed((): Msg | null => {
    const p = this.place();
    if (!p) return null;
    if (!inTunisia(p)) return { key: 'outside', tone: 'error' };
    if (p.source === 'gps' && (p.accuracy ?? 0) > ROUGH_GPS) {
      return { key: 'moveRough', tone: 'warn', vars: { acc: accuracyLabel(p.accuracy, this.i18n.lang()) } };
    }
    const c = this.cityPoint();
    if (c?.point && c.key === norm(this.city())) {
      const km = distanceKm(p, c.point);
      if (km > MAX_KM_FROM_CITY) return { key: 'tooFar', tone: 'error', vars: { km: String(Math.round(km)), city: this.city().trim() } };
    }
    return null;
  });
  protected readonly linkError = computed(() => {
    const link = this.mapsLink().trim();
    if (this.errors().mapsLink) return this.errors().mapsLink;
    return this.linkTouched() && link && !isLocationText(link) ? this.t().request.errors.mapsLink : '';
  });
  protected readonly googleLink = computed(() => {
    const p = this.place();
    return p ? mapsOpenUrl({ point: p }) : '';
  });

  private L?: typeof Leaflet;
  private map?: Leaflet.Map;
  private marker?: Leaflet.Marker;
  private linkTimer?: ReturnType<typeof setTimeout>;
  private lastLink = '';
  private lastNominatim = 0;

  constructor() {
    afterNextRender(() => void this.initMap());
    effect(() => {
      const p = this.place();
      if (this.mapReady()) untracked(() => this.showMarker(p));
    });
    // A confirmed pin that no longer passes the checks (e.g. the city was changed) must be confirmed again
    effect(() => {
      if (this.problem() && untracked(this.confirmed)) this.confirmed.set(false);
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.linkTimer);
      this.map?.remove();
    });
  }

  // ---------- Map ----------
  private async initMap(): Promise<void> {
    // Leaflet 1.x is a CommonJS module: its functions sit on "default" once bundled
    const mod = await import('leaflet');
    const L = ((mod as unknown as { default?: typeof Leaflet }).default ?? mod) as typeof Leaflet;
    this.L = L;
    const p = this.place();
    const map = L.map(this.mapEl().nativeElement, { center: p ?? TUNISIA, zoom: p ? 17 : 6, scrollWheelZoom: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(map);
    map.attributionControl.setPrefix(false);
    map.on('click', (e: Leaflet.LeafletMouseEvent) => this.placeByHand(e.latlng));
    this.map = map;
    this.mapReady.set(true);
    // The step appears with an animation: measure the map again once it has its final size
    setTimeout(() => map.invalidateSize(), 400);
    if (!p && this.city().trim()) {
      const cityPoint = await this.lookupCity();
      if (cityPoint && !this.place()) map.setView(cityPoint, 13);
    }
  }

  private showMarker(p: Place | null): void {
    const L = this.L;
    const map = this.map;
    if (!L || !map) return;
    if (!p) {
      this.marker?.remove();
      this.marker = undefined;
      return;
    }
    if (!this.marker) {
      this.marker = L.marker(p, {
        draggable: true,
        autoPan: true,
        title: this.t().request.place.dragPin,
        icon: L.divIcon({ className: 'pp-pin', html: PIN_SVG, iconSize: [34, 44], iconAnchor: [17, 43] }),
      }).addTo(map);
      this.marker.on('dragend', () => this.placeByHand(this.marker!.getLatLng(), false));
    } else {
      this.marker.setLatLng(p);
    }
  }

  private setPlace(point: Point, source: PlaceSource, accuracy: number | null = null, zoom?: number): void {
    const p: Place = { lat: round6(point.lat), lng: round6(point.lng), source, accuracy };
    this.place.set(p);
    this.confirmed.set(false);
    if (zoom) this.map?.setView(p, zoom);
  }

  /** Click on the map, dragged pin, or "pin at the centre" */
  private placeByHand(point: Point, zoomIn = true): void {
    const far = (this.map?.getZoom() ?? 0) < 15;
    this.setPlace(point, 'pin', null, zoomIn && far ? 17 : undefined);
    this.message.set(far && zoomIn ? { key: 'zoomedIn', tone: 'info' } : null);
  }

  protected pinCenter(): void {
    if (this.map) this.placeByHand(this.map.getCenter());
  }

  // ---------- Address search (OpenStreetMap Nominatim) ----------
  private async nominatim(query: string, settlement: boolean): Promise<GeocodeResult[]> {
    const gap = this.lastNominatim + NOMINATIM_GAP_MS - Date.now();
    if (gap > 0) await wait(gap);
    this.lastNominatim = Date.now();
    return firstValueFrom(this.api.geocode(query, this.i18n.lang(), settlement));
  }

  /** Finds the typed city (kept until the city changes). Null when unknown or when the search failed. */
  private async lookupCity(): Promise<Point | null> {
    const city = this.city().trim();
    const key = norm(city);
    if (key.length < 2) return null;
    const known = this.cityPoint();
    if (known?.key === key) return known.point;
    try {
      let [hit] = await this.nominatim(city, true);
      if (!hit) [hit] = await this.nominatim(city, false);
      const point = hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
      if (norm(this.city()) === key) this.cityPoint.set({ key, point });
      return point;
    } catch {
      return null; // offline or refused: no distance check this time
    }
  }

  protected onCityLeave(): void {
    void this.lookupCity();
  }

  protected async find(): Promise<void> {
    const city = this.city().trim();
    const address = this.address().trim();
    if (!city && !address) {
      this.message.set({ key: 'typeFirst', tone: 'warn' });
      return;
    }
    if (this.busy()) return;
    this.busy.set('search');
    this.message.set(null);
    try {
      const cityPoint = await this.lookupCity();
      const [hit] = address ? await this.nominatim([address, city].filter(Boolean).join(', '), false) : [];
      if (hit) {
        const point = { lat: Number(hit.lat), lng: Number(hit.lon) };
        // A result far from the typed city is another place with the same name
        if (!cityPoint || distanceKm(point, cityPoint) <= MAX_KM_FROM_CITY) {
          this.setPlace(point, 'search', null, 17);
          this.message.set({ key: 'found', tone: 'ok' });
          return;
        }
      }
      if (cityPoint) {
        this.map?.setView(cityPoint, 14);
        this.message.set({ key: 'notFound', tone: 'info', vars: { city } });
      } else {
        this.message.set({ key: city ? 'cityNotFound' : 'notFoundNoCity', tone: 'warn' });
      }
    } catch {
      this.message.set({ key: 'searchFailed', tone: 'warn' });
    } finally {
      this.busy.set('');
    }
  }

  // ---------- Phone GPS ----------
  protected locate(): void {
    if (this.busy()) return;
    if (!navigator.geolocation) {
      this.message.set({ key: 'gpsUnsupported', tone: 'warn' });
      return;
    }
    this.busy.set('gps');
    this.message.set(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const rough = accuracy > ROUGH_GPS;
        this.setPlace({ lat: latitude, lng: longitude }, 'gps', Math.round(accuracy), rough ? 15 : 17);
        this.message.set(rough ? null : { key: 'gpsOk', tone: 'ok', vars: { acc: accuracyLabel(accuracy, this.i18n.lang()) } });
        this.busy.set('');
      },
      (err) => {
        this.message.set({ key: err.code === err.PERMISSION_DENIED ? 'gpsDenied' : 'gpsFailed', tone: 'warn' });
        this.busy.set('');
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 },
    );
  }

  // ---------- Google Maps link ----------
  protected onLinkInput(value: string): void {
    this.mapsLink.set(value);
    clearTimeout(this.linkTimer);
    this.linkTimer = setTimeout(() => void this.readLink(), 700);
  }

  protected onLinkLeave(): void {
    this.linkTouched.set(true);
    clearTimeout(this.linkTimer);
    void this.readLink();
  }

  private async readLink(): Promise<void> {
    const link = this.mapsLink().trim();
    if (!link || link === this.lastLink || !isLocationText(link)) return;
    this.lastLink = link;
    const point = parsePoint(link);
    if (point) {
      this.setPlace(point, 'link', null, 17);
      this.message.set({ key: 'linkOk', tone: 'ok' });
      return;
    }
    if (!isMapsUrl(link)) return;
    this.busy.set('link');
    try {
      // Short links (maps.app.goo.gl) are read by our server
      const found = await firstValueFrom(this.api.resolveLink(link));
      if (this.mapsLink().trim() === link) {
        this.setPlace(found, 'link', null, 17);
        this.message.set({ key: 'linkOk', tone: 'ok' });
      }
    } catch {
      this.message.set({ key: 'linkNotRead', tone: 'warn' });
    } finally {
      this.busy.set('');
    }
  }

  // ---------- Confirmation ----------
  protected async confirm(): Promise<void> {
    if (!this.place() || this.busy()) return;
    // Make sure the "near the typed city" check has run
    if (this.city().trim()) await this.lookupCity();
    if (this.problem()) return;
    this.confirmed.set(true);
    this.message.set(null);
  }

  protected text(m: Msg): string {
    let s = this.t().request.place[m.key] as string;
    for (const [k, v] of Object.entries(m.vars ?? {})) s = s.replace(`{${k}}`, v);
    return s;
  }

  protected value(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
