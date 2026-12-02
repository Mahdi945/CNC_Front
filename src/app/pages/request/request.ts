import { ChangeDetectionStrategy, Component, DOCUMENT, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { I18n } from '../../core/i18n/i18n.service';
import { Api } from '../../core/api.service';
import { SITE } from '../../core/site';
import { MACHINES, MachineKey } from '../../core/content';
import type { Dict } from '../../core/i18n/fr';
import { Icon } from '../../shared/icon';

type RequestType = keyof Dict['request']['types'];
type Urgency = keyof Dict['request']['urgency'];
type Preferred = keyof Dict['request']['preferred'];
type ErrorKey = keyof Dict['request']['errors'];

interface PhotoItem {
  file: File;
  url: string;
}

const MAX_PHOTOS = 5;
const MAX_SIZE = 8 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RX = /^\+?[0-9 ().-]{8,25}$/;

@Component({
  selector: 'app-request-page',
  imports: [RouterLink, Icon],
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
    preferredContact: signal<Preferred>('phone'),
    website: signal(''), // honeypot
  };
  protected readonly photos = signal<PhotoItem[]>([]);
  protected readonly photoError = signal<ErrorKey | null>(null);
  protected readonly dragging = signal(false);
  protected readonly touched = signal(false);
  protected readonly sending = signal(false);
  protected readonly progress = signal(0);
  protected readonly serverError = signal<ErrorKey | null>(null);
  protected readonly result = signal<string | null>(null);
  protected readonly copied = signal(false);

  protected readonly errors = computed(() => {
    const e: Partial<Record<'machine' | 'company' | 'phone' | 'email', ErrorKey>> = {};
    if (!this.f.machineCategory()) e.machine = 'machine';
    if (this.f.company().trim().length < 2) e.company = 'company';
    if (!PHONE_RX.test(this.f.phone().trim())) e.phone = 'phone';
    if (!EMAIL_RX.test(this.f.email().trim())) e.email = 'email';
    return e;
  });

  private readonly stepFields: ('machine' | 'company' | 'phone' | 'email')[][] = [['machine'], [], ['company', 'phone', 'email']];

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

  protected stepValid(i: number): boolean {
    const e = this.errors();
    return this.stepFields[i].every((k) => !e[k]);
  }

  protected showError(field: 'machine' | 'company' | 'phone' | 'email'): ErrorKey | null {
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
  protected addFiles(list: FileList | null): void {
    if (!list) return;
    this.photoError.set(null);
    const current = [...this.photos()];
    for (const file of Array.from(list)) {
      if (current.length >= MAX_PHOTOS) {
        this.photoError.set('photoCount');
        break;
      }
      if (!PHOTO_TYPES.includes(file.type)) {
        this.photoError.set('photoType');
        continue;
      }
      if (file.size > MAX_SIZE) {
        this.photoError.set('photoSize');
        continue;
      }
      current.push({ file, url: URL.createObjectURL(file) });
    }
    this.photos.set(current);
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
        this.serverError.set(err.status === 429 ? 'rate' : 'server');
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
