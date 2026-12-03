import { ChangeDetectionStrategy, Component, DOCUMENT, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { I18n } from '../../core/i18n/i18n.service';
import { Api } from '../../core/api.service';
import { SITE } from '../../core/site';
import { MACHINES, MachineKey } from '../../core/content';
import type { Dict } from '../../core/i18n/fr';
import { Icon } from '../../shared/icon';
import { shrinkPhoto } from '../../shared/shrink-photo';
import { isLocationText } from '../../shared/geo';
import { Place, PlacePicker } from './place-picker';

type RequestType = keyof Dict['request']['types'];
type Urgency = keyof Dict['request']['urgency'];
type Preferred = keyof Dict['request']['preferred'];
type ErrorKey = keyof Dict['request']['errors'];
type Field = 'machine' | 'company' | 'phone' | 'email' | 'city' | 'address' | 'mapsLink' | 'place';

interface PhotoItem {
  file: File;
  url: string;
}

const MAX_PHOTOS = 5;
/** Largest file we try to read (photos are shrunk before sending) */
const MAX_INPUT = 40 * 1024 * 1024;
/** Same limits as the backend: the host refuses uploads over 4.5 MB */
const MAX_SIZE = 4 * 1024 * 1024;
const MAX_TOTAL = 4 * 1024 * 1024;
/** Backend field name -> form field */
const SERVER_FIELDS: Record<string, Field> = {
  machineCategory: 'machine', company: 'company', phone: 'phone', email: 'email',
  city: 'city', address: 'address', mapsLink: 'mapsLink', lat: 'place', lng: 'place', placeSource: 'place',
};
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RX = /^\+?[0-9 ().-]{8,25}$/;

@Component({
  selector: 'app-request-page',
  imports: [RouterLink, Icon, PlacePicker],
  templateUrl: './request.html',
  styleUrl: './request.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestPage implements OnDestroy {
  /** Pre-selection from links: /demande?machine=cnc_lathe&type=training */
  readonly machine = input<string>();
  readonly type = input<string>();

  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  private readonly api = inject(Api);
  private readonly doc = inject(DOCUMENT);
  protected readonly site = SITE;
  protected readonly machines = MACHINES;
  protected readonly types: RequestType[] = ['repair', 'maintenance', 'installation', 'programming', 'retrofit', 'training', 'other'];
  protected readonly urgencies: Urgency[] = ['normal', 'urgent', 'stopped'];
  protected readonly preferences: Preferred[] = ['phone', 'whatsapp', 'email'];

  protected readonly step = signal(0);
  protected readonly f = {
    type: signal<RequestType>('repair'),
    machineCategory: signal<MachineKey | ''>(''),
    machineBrand: signal(''),
    machineModel: signal(''),
    controller: signal(''),
    urgency: signal<Urgency>('normal'),
    errorCode: signal(''),
    description: signal(''),
    company: signal(''),
    contactName: signal(''),
    phone: signal(''),
    email: signal(''),
    city: signal(''),
    address: signal(''),
    mapsLink: signal(''),
    preferredContact: signal<Preferred>('phone'),
    website: signal(''), // honeypot
  };
  protected readonly photos = signal<PhotoItem[]>([]);
  protected readonly photoError = signal<ErrorKey | null>(null);
  /** Photos being shrunk before they are added */
  protected readonly processing = signal(false);
  /** Values the server refused (the error disappears as soon as the field is changed) */
  private readonly rejected = signal<Partial<Record<Field, string>>>({});
  protected readonly dragging = signal(false);
  protected readonly touched = signal(false);
  protected readonly sending = signal(false);
  protected readonly progress = signal(0);
  protected readonly serverError = signal<ErrorKey | null>(null);
  protected readonly result = signal<string | null>(null);
  protected readonly copied = signal(false);

  // ---------- Place of the job (required: a pin confirmed on the map) ----------
  protected readonly place = signal<Place | null>(null);
  protected readonly placeConfirmed = signal(false);

  protected readonly errors = computed(() => {
    const e: Partial<Record<Field, ErrorKey>> = {};
    const value: Record<Field, string> = {
      machine: this.f.machineCategory(),
      company: this.f.company().trim(),
      phone: this.f.phone().trim(),
      email: this.f.email().trim(),
      city: this.f.city().trim(),
      address: this.f.address().trim(),
      mapsLink: this.f.mapsLink().trim(),
      place: this.placeKey(),
    };
    if (!value.machine) e.machine = 'machine';
    if (value.company.length < 2) e.company = 'company';
    if (!PHONE_RX.test(value.phone)) e.phone = 'phone';
    if (!EMAIL_RX.test(value.email)) e.email = 'email';
    if (value.city.length < 2) e.city = 'city';
    if (value.address.length < 5) e.address = 'address';
    if (value.mapsLink && !isLocationText(value.mapsLink)) e.mapsLink = 'mapsLink';
    if (!this.place() || !this.placeConfirmed()) e.place = 'place';
    const rejected = this.rejected();
    for (const k of Object.keys(rejected) as Field[]) if (rejected[k] === value[k]) e[k] ??= k === 'place' ? 'placeInvalid' : k;
    return e;
  });

  private readonly stepFields: Field[][] = [['machine'], [], ['company', 'phone', 'email', 'city', 'address', 'mapsLink', 'place']];

  /** Translated errors for the place section */
  protected readonly placeErrors = computed(() => {
    const e = this.t().request.errors;
    const text = (f: Field) => {
      const k = this.showError(f);
      return k ? e[k] : undefined;
    };
    return { city: text('city'), address: text('address'), mapsLink: text('mapsLink'), place: text('place') };
  });

  constructor() {
    effect(() => {
      const m = this.machine();
      if (m && MACHINES.some((x) => x.key === m)) this.f.machineCategory.set(m as MachineKey);
    });
    effect(() => {
      const t = this.type();
      if (t && this.types.includes(t as RequestType)) this.f.type.set(t as RequestType);
    });
  }

  /** The pin as text, so a pin the server refused stays marked until it moves */
  private placeKey(): string {
    const p = this.place();
    return p ? `${p.lat},${p.lng}` : '';
  }

  protected stepValid(i: number): boolean {
    const e = this.errors();
    return this.stepFields[i].every((k) => !e[k]);
  }

  protected showError(field: Field): ErrorKey | null {
    return this.touched() ? (this.errors()[field] ?? null) : null;
  }

  protected next(): void {
    this.touched.set(true);
    if (!this.stepValid(this.step())) {
      this.focusFirstError();
      return;
    }
    this.touched.set(false);
    this.step.update((s) => Math.min(2, s + 1));
    this.scrollToForm();
  }

  protected back(): void {
    this.step.update((s) => Math.max(0, s - 1));
    this.scrollToForm();
  }

  protected goTo(i: number): void {
    if (i < this.step() || [...Array(i).keys()].every((s) => this.stepValid(s))) {
      this.step.set(i);
      this.scrollToForm();
    }
  }

  // ---------- Photos ----------
  /** Adds photos after making them lighter (resized JPEG), so several phone photos fit in one upload. */
  protected async addFiles(list: FileList | null): Promise<void> {
    if (!list?.length || this.processing()) return;
    const files = Array.from(list);
    this.photoError.set(null);
    this.processing.set(true);
    try {
      const current = [...this.photos()];
      for (const file of files) {
        if (current.length >= MAX_PHOTOS) {
          this.photoError.set('photoCount');
          break;
        }
        if (!PHOTO_TYPES.includes(file.type)) {
          this.photoError.set('photoType');
          continue;
        }
        if (file.size > MAX_INPUT) {
          this.photoError.set('photoSize');
          continue;
        }
        const small = await shrinkPhoto(file);
        if (small.size > MAX_SIZE) {
          this.photoError.set('photoSize');
          continue;
        }
        if (current.reduce((sum, p) => sum + p.file.size, 0) + small.size > MAX_TOTAL) {
          this.photoError.set('tooLarge');
          break;
        }
        current.push({ file: small, url: URL.createObjectURL(small) });
      }
      this.photos.set(current);
    } finally {
      this.processing.set(false);
    }
  }

  protected removePhoto(i: number): void {
    const list = [...this.photos()];
    const [removed] = list.splice(i, 1);
    URL.revokeObjectURL(removed.url);
    this.photos.set(list);
    this.photoError.set(null);
  }

  protected drop(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(false);
    this.addFiles(e.dataTransfer?.files ?? null);
  }

  // ---------- Submit ----------
  protected submit(): void {
    if (this.sending() || this.processing()) return;
    this.touched.set(true);
    const firstInvalid = [0, 1, 2].find((s) => !this.stepValid(s));
    if (firstInvalid !== undefined) {
      this.step.set(firstInvalid);
      this.focusFirstError();
      return;
    }
    const form = new FormData();
    for (const [key, sig] of Object.entries(this.f)) form.append(key, String(sig()).trim());
    form.append('language', this.i18n.lang());
    const pl = this.place();
    if (pl) {
      form.append('lat', String(pl.lat));
      form.append('lng', String(pl.lng));
      form.append('placeSource', pl.source);
      if (pl.accuracy !== null) form.append('accuracy', String(pl.accuracy));
    }
    for (const p of this.photos()) form.append('photos', p.file, p.file.name);

    this.sending.set(true);
    this.serverError.set(null);
    this.progress.set(0);
    this.api.createRequest(form).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) this.progress.set(event.loaded / event.total);
        if (event.type === HttpEventType.Response) {
          this.result.set(event.body?.trackingCode ?? null);
          this.sending.set(false);
          this.scrollToForm();
        }
      },
      error: (err: HttpErrorResponse) => {
        this.sending.set(false);
        const fields = err.status === 400 ? Object.keys(err.error?.fields ?? {}) : [];
        const known = fields.map((k) => SERVER_FIELDS[k]).filter(Boolean);
        if (known.length) {
          // Show the refused fields like the form's own errors and go back to the first step that has one
          const values: Record<Field, string> = {
            machine: this.f.machineCategory(),
            company: this.f.company().trim(),
            phone: this.f.phone().trim(),
            email: this.f.email().trim(),
            city: this.f.city().trim(),
            address: this.f.address().trim(),
            mapsLink: this.f.mapsLink().trim(),
            place: this.placeKey(),
          };
          this.rejected.set(Object.fromEntries(known.map((k) => [k, values[k]])));
          this.touched.set(true);
          this.step.set([0, 1, 2].find((s) => !this.stepValid(s)) ?? 2);
          this.focusFirstError();
        }
        this.serverError.set(
          known.length || err.status === 400 ? 'invalid'
          : err.status === 429 ? 'rate'
          : err.status === 413 ? 'tooLarge'
          : err.status === 0 ? 'offline'
          : 'server',
        );
      },
    });
  }

  protected async copy(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      /* clipboard not available */
    }
  }

  protected reset(): void {
    for (const p of this.photos()) URL.revokeObjectURL(p.url);
    this.photos.set([]);
    this.f.machineCategory.set('');
    for (const key of ['machineBrand', 'machineModel', 'controller', 'errorCode', 'description'] as const) this.f[key].set('');
    this.f.urgency.set('normal');
    this.result.set(null);
    this.touched.set(false);
    this.step.set(0);
  }

  protected value(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  private scrollToForm(): void {
    this.doc.getElementById('request-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private focusFirstError(): void {
    setTimeout(() => (this.doc.querySelector('#request-form .invalid, #request-form [aria-invalid="true"]') as HTMLElement | null)?.focus());
  }

  ngOnDestroy(): void {
    for (const p of this.photos()) URL.revokeObjectURL(p.url);
  }
}
