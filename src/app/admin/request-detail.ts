import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { Icon } from '../shared/icon';
import { RequestStatus } from '../core/api.service';
import { AdminRequest, AdminService, Notification } from './admin.service';
import { MapTarget, accuracyLabel, addressQuery, isMapsUrl, mapsDirectionsUrl, mapsEmbedUrl, mapsOpenUrl, parsePoint } from '../shared/geo';
import { Modal } from '../shared/modal';
import { LANG_LABEL, STATUS, STATUSES, URGENCY, fmtDate, machineLabel, typeLabel } from './admin-labels';

/** Browsers (except Safari) cannot display HEIC photos: those are offered as a download instead. */
const VIEWABLE = ['image/jpeg', 'image/png', 'image/webp'];

/** What the admin sees after saving, depending on what happened to the e-mail to the customer. */
const SAVED_MESSAGE: Record<Notification, { text: string; ok: boolean }> = {
  sent: { text: 'Enregistré — le client a été prévenu par e-mail.', ok: true },
  none: { text: 'Enregistré.', ok: true },
  disabled: { text: 'Enregistré, mais le client n’a PAS été prévenu : les e-mails ne sont pas configurés sur le serveur.', ok: false },
  failed: { text: 'Enregistré, mais l’e-mail au client n’a pas pu partir. Prévenez-le par téléphone ou WhatsApp.', ok: false },
};

type PhotoState = { url: string | null; failed: boolean; viewable: boolean };

/** How the customer found the point they confirmed on the map */
const PLACE_SOURCE: Record<string, string> = {
  gps: 'position GPS de son téléphone',
  link: 'lien Google Maps',
  search: 'adresse trouvée sur la carte',
  pin: 'placé à la main sur la carte',
};

@Component({
  selector: 'app-request-detail',
  imports: [RouterLink, Icon, Modal],
  templateUrl: './request-detail.html',
  styleUrls: ['./admin-shell.css', './request-detail.css'],
  host: { '(document:keydown)': 'onKey($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestDetail {
  /** Route parameter /admin/demandes/:id */
  readonly id = input.required<string>();

  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly STATUS = STATUS;
  protected readonly STATUSES = STATUSES;
  protected readonly URGENCY = URGENCY;
  protected readonly LANG_LABEL = LANG_LABEL;
  protected readonly machineLabel = machineLabel;
  protected readonly typeLabel = typeLabel;
  protected readonly fmtDate = fmtDate;

  protected readonly req = signal<AdminRequest | null>(null);
  protected readonly notFound = signal(false);
  protected readonly photos = signal<PhotoState[]>([]);
  protected readonly zoom = signal<number | null>(null);
  /** Indexes of the photos that can be shown in the zoom view */
  private readonly zoomable = computed(() =>
    this.photos().flatMap((p, i) => (p.url && p.viewable ? [i] : [])),
  );
  protected readonly zoomCount = computed(() => this.zoomable().length);

  // Status update form
  protected readonly newStatus = signal<RequestStatus>('new');
  protected readonly scheduledAt = signal('');
  protected readonly note = signal('');
  protected readonly notify = signal(true);
  protected readonly saving = signal(false);
  protected readonly saved = signal<{ text: string; ok: boolean } | null>(null);
  // Private notes
  protected readonly notes = signal('');
  protected readonly notesState = signal<'saved' | 'dirty' | 'saving' | 'error'>('saved');
  protected readonly actionError = signal('');
  /** Delete confirmation window, and the deletion in progress */
  protected readonly confirmDelete = signal(false);
  protected readonly deleting = signal(false);

  protected readonly digits = computed(() => {
    const d = (this.req()?.phone ?? '').replace(/\D/g, '');
    return d.length === 8 ? `216${d}` : d;
  });
  protected readonly waLink = computed(() => {
    const code = this.req()?.trackingCode ?? '';
    return `https://wa.me/${this.digits()}?text=${encodeURIComponent(`Bonjour, ici Mongi Bey (CNC Service) au sujet de votre demande ${code}`)}`;
  });
  protected readonly mailLink = computed(() => {
    const r = this.req();
    return r ? `mailto:${r.email}?subject=${encodeURIComponent(`Votre demande ${r.trackingCode}`)}` : '';
  });
  /**
   * Where to go, best first: the customer's Google Maps link, their phone's GPS position, then the typed address.
   * kind says how sure the place is.
   */
  protected readonly place = computed(() => {
    const r = this.req();
    if (!r) return null;
    const address = [r.address, r.city].filter(Boolean).join(', ');
    const link = r.mapsLink && isMapsUrl(r.mapsLink) ? r.mapsLink : '';
    let target: MapTarget | null = null;
    let kind: 'exact' | 'check' | 'none' = 'none';
    let note = 'Aucune adresse donnée — demandez-la au client.';
    let badge = '';
    const linkPoint = parsePoint(r.mapsLink);
    if (r.place) {
      target = { point: { lat: r.place.lat, lng: r.place.lng } };
      kind = 'exact';
      if (r.place.source === 'search') {
        // Picked by the customer from the OpenStreetMap suggestions
        badge = 'vérifiée';
        note = `Adresse vérifiée sur OpenStreetMap : ${r.place.label || address}.`;
      } else {
        // Requests sent while the form had a map
        const acc = r.place.source === 'gps' && r.place.accuracy ? ` (${accuracyLabel(r.place.accuracy)})` : '';
        note = `Repère confirmé par le client sur la carte — ${PLACE_SOURCE[r.place.source] ?? r.place.source}${acc}.`;
      }
    } else if (linkPoint) {
      // Requests sent before the map was required
      [target, kind, note] = [{ point: linkPoint }, 'exact', 'Lien Google Maps envoyé par le client.'];
    } else if (address) {
      [target, kind, note] = [
        { query: addressQuery(r.address, r.city) },
        'check',
        'Adresse tapée par le client — la carte montre une position approximative, à confirmer au téléphone.',
      ];
    }
    return {
      kind,
      badge: badge || (kind === 'exact' ? 'exact' : kind === 'none' ? 'inconnu' : 'à vérifier'),
      note,
      address,
      link,
      coords: r.place ? `${r.place.lat}, ${r.place.lng}` : '',
      open: target ? mapsOpenUrl(target) : null,
      directions: target ? mapsDirectionsUrl(target) : null,
      target,
    };
  });
  protected readonly satellite = signal(false);
  protected readonly mapSrc = computed(() => {
    const target = this.place()?.target;
    return target ? this.sanitizer.bypassSecurityTrustResourceUrl(mapsEmbedUrl(target, this.satellite())) : null;
  });

  protected readonly dateChanged = computed(() => {
    const r = this.req();
    return !!r && this.scheduledAt() !== this.toLocalInput(r.scheduledAt);
  });
  protected readonly changed = computed(() => {
    const r = this.req();
    return !!r && (this.newStatus() !== r.status || !!this.note().trim() || this.dateChanged());
  });

  private savedTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => this.load(this.id()));
    inject(DestroyRef).onDestroy(() => {
      this.revokePhotos();
      clearTimeout(this.savedTimer);
    });
  }

  private load(id: string): void {
    this.admin.get(id).subscribe({
      next: (r) => {
        this.setReq(r);
        this.notes.set(r.adminNotes);
        this.notesState.set('saved');
        this.loadPhotos(r);
      },
      error: () => this.notFound.set(true),
    });
  }

  /** Shows the request as the server returned it. The private notes field is left alone: it may hold unsaved text. */
  private setReq(r: AdminRequest): void {
    this.req.set(r);
    this.newStatus.set(r.status);
    this.scheduledAt.set(this.toLocalInput(r.scheduledAt));
    this.note.set('');
  }

  private revokePhotos(): void {
    this.photos().forEach((p) => p.url && URL.revokeObjectURL(p.url));
  }

  private loadPhotos(r: AdminRequest): void {
    this.revokePhotos();
    this.photos.set(r.photos.map((p) => ({ url: null, failed: false, viewable: VIEWABLE.includes(p.contentType) })));
    r.photos.forEach((p, i) =>
      this.admin.photo(p.fileId).subscribe({
        next: (blob) => this.photos.update((list) => list.map((x, j) => (j === i ? { ...x, url: URL.createObjectURL(blob) } : x))),
        error: () => this.photos.update((list) => list.map((x, j) => (j === i ? { ...x, failed: true } : x))),
      }),
    );
  }

  protected save(): void {
    const r = this.req();
    if (!r || this.saving()) return;
    this.saving.set(true);
    this.saved.set(null);
    const when = this.scheduledAt() ? new Date(this.scheduledAt()) : null;
    this.admin
      .update(r._id, {
        status: this.newStatus(),
        // Sent only when it changed: a new date, or null when the field was emptied
        scheduledAt: this.dateChanged() ? (when && !isNaN(when.getTime()) ? when.toISOString() : null) : undefined,
        note: this.note().trim() || undefined,
        notifyCustomer: this.notify(),
      })
      .subscribe({
        next: ({ notification, ...updated }) => {
          this.setReq(updated);
          this.saving.set(false);
          this.showSaved(SAVED_MESSAGE[notification] ?? SAVED_MESSAGE.none);
        },
        error: () => {
          this.saving.set(false);
          this.showSaved({ text: 'Erreur : la modification n’a pas été enregistrée. Réessayez.', ok: false });
        },
      });
  }

  private showSaved(message: { text: string; ok: boolean }): void {
    clearTimeout(this.savedTimer);
    this.saved.set(message);
    // Good news fades away; problems stay on screen until the next save
    if (message.ok) this.savedTimer = setTimeout(() => this.saved.set(null), 5000);
  }

  protected editNotes(value: string): void {
    this.notes.set(value);
    this.notesState.set('dirty');
  }

  protected saveNotes(): void {
    const r = this.req();
    const state = this.notesState();
    if (!r || state === 'saved' || state === 'saving') return;
    const sent = this.notes();
    this.notesState.set('saving');
    this.admin.update(r._id, { adminNotes: sent }).subscribe({
      // If the text changed while saving, it still needs saving
      next: () => this.notesState.set(this.notes() === sent ? 'saved' : 'dirty'),
      error: () => this.notesState.set('error'),
    });
  }

  protected askRemove(): void {
    this.actionError.set('');
    this.confirmDelete.set(true);
  }

  protected remove(): void {
    const r = this.req();
    if (!r || this.deleting()) return;
    this.actionError.set('');
    this.deleting.set(true);
    this.admin.remove(r._id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmDelete.set(false);
        this.router.navigate(['/admin']);
      },
      error: () => {
        this.deleting.set(false);
        this.actionError.set('La suppression a échoué. Vérifiez la connexion et réessayez.');
      },
    });
  }

  /** Downloads a photo the browser cannot display (HEIC) */
  protected download(i: number): void {
    const r = this.req();
    const url = this.photos()[i]?.url;
    if (!r || !url) return;
    Object.assign(document.createElement('a'), { href: url, download: r.photos[i].filename }).click();
  }

  protected openZoom(i: number): void {
    if (this.photos()[i]?.viewable && this.photos()[i]?.url) this.zoom.set(i);
  }

  protected zoomStep(step: number): void {
    const list = this.zoomable();
    const z = this.zoom();
    if (z === null || !list.length) return;
    const pos = list.indexOf(z);
    this.zoom.set(list[(pos + step + list.length) % list.length]);
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.zoom() === null) return;
    if (e.key === 'Escape') this.zoom.set(null);
    else if (e.key === 'ArrowRight') this.zoomStep(1);
    else if (e.key === 'ArrowLeft') this.zoomStep(-1);
  }

  /** ISO date -> value for <input type="datetime-local"> in local time */
  private toLocalInput(iso: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  protected v(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
