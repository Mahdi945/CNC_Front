import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { Icon } from '../shared/icon';
import { RequestStatus } from '../core/api.service';
import { AdminRequest, AdminService } from './admin.service';
import { MapTarget, accuracyLabel, addressQuery, isMapsUrl, mapsDirectionsUrl, mapsEmbedUrl, mapsOpenUrl, parsePoint } from '../shared/geo';
import { Modal } from '../shared/modal';
import { HttpErrorResponse } from '@angular/common/http';
import { LANG_LABEL, STATUS, STATUSES, URGENCY, fmtDate, fromTunisInput, machineLabel, toTunisInput, typeLabel } from './admin-labels';

/** Browsers (except Safari) cannot display HEIC photos: those are offered as a download instead. */
const VIEWABLE = ['image/jpeg', 'image/png', 'image/webp'];

/** Example message for the customer, by status */
const NOTE_EXAMPLE: Record<RequestStatus, string> = {
  new: 'ex. Bien reçu, je vous appelle demain matin.',
  scheduled: 'ex. Je passe avec la carte de remplacement. Merci de prévoir l’accès à l’armoire.',
  in_progress: 'ex. Diagnostic fait : la carte d’axe X est en cause.',
  waiting_parts: 'ex. Carte commandée, livraison prévue sous 10 jours. Je vous rappelle dès réception.',
  done: 'ex. Machine remise en marche et testée. Merci de votre confiance.',
  cancelled: 'ex. Annulée à votre demande. N’hésitez pas à nous recontacter.',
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
  /**
   * Visits on site being edited: date as in <input type="datetime-local">, in Tunisia's time.
   * partial: the date field is half filled in (the browser then reports no value).
   */
  protected readonly visits = signal<{ at: string; label: string; partial?: boolean }[]>([]);
  /** The empty line "Planifiée" opened by itself, taken away if another status is chosen */
  private autoLine = false;
  /** Save was pressed: the form now shows what is missing */
  protected readonly tried = signal(false);
  protected readonly note = signal('');
  protected readonly notify = signal(true);
  protected readonly saving = signal(false);
  /** "Enregistré" window; says whether the customer was e-mailed ('none': no e-mail asked or nothing to tell) */
  protected readonly saved = signal<'sent' | 'none' | 'not-sent' | 'mail-off' | null>(null);
  /** The save failed: no answer (window with "Réessayer"), or the server refused what was sent */
  protected readonly saveError = signal<'network' | 'refused' | null>(null);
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

  protected readonly visitsChanged = computed(() => {
    const r = this.req();
    const saved = (r?.visits ?? []).map((v) => ({ at: toTunisInput(v.at), label: v.label }));
    const now = this.visits().map((v) => ({ at: v.partial ? '' : v.at, label: v.label.trim() }));
    return !!r && JSON.stringify(now) !== JSON.stringify(saved);
  });
  protected readonly changed = computed(() => {
    const r = this.req();
    return !!r && (this.newStatus() !== r.status || !!this.note().trim() || this.visitsChanged());
  });
  /** Visits still to come (from 12 h ago: one entered late still counts) */
  protected readonly upcoming = computed(() => this.visits().filter((v) => !this.badDate(v) && !this.isPast(v.at)).length);
  /** The saved request had a visit to come */
  private readonly savedUpcoming = computed(() => (this.req()?.visits ?? []).some((v) => !this.isPast(toTunisInput(v.at))));

  /** What each status needs before it can be saved; empty when all is right */
  protected readonly problems = computed(() => {
    const r = this.req();
    if (!r) return [];
    const s = this.newStatus();
    const list: string[] = [];
    if (this.visits().some((v) => this.badDate(v))) list.push('Indiquez la date et l’heure complètes de chaque intervention, ou retirez la ligne vide.');
    const times = this.visits().filter((v) => !this.badDate(v)).map((v) => v.at);
    if (new Set(times).size < times.length) list.push('Deux interventions ont la même date et heure : modifiez ou retirez l’une d’elles.');
    // As on the server: when the request becomes "Planifiée", or when its visit to come is taken off.
    // One already planned whose visit is simply over can still be saved (a message, a label).
    if (s === 'scheduled' && !this.upcoming() && (s !== r.status || this.savedUpcoming()))
      list.push('« Planifiée » : ajoutez la date de l’intervention à venir.');
    if (s === 'cancelled' && s !== r.status && this.notify() && !this.note().trim())
      list.push('Écrivez au client le motif de l’annulation, ou décochez « Prévenir le client ».');
    return list;
  });
  /** Things worth a look, which do not block saving */
  protected readonly hints = computed(() => {
    const r = this.req();
    if (!r) return [];
    const s = this.newStatus();
    const list: string[] = [];
    const left = this.visits().filter((v) => !this.badDate(v) && fromTunisInput(v.at) > Date.now()).length;
    if (s === 'scheduled' && s === r.status && !this.upcoming() && !this.savedUpcoming())
      list.push('Plus aucune intervention à venir : ajoutez la prochaine, ou changez le statut.');
    if ((s === 'done' || s === 'cancelled') && left)
      list.push(left === 1
        ? 'Il reste une intervention à venir : retirez-la si elle n’a plus lieu.'
        : `Il reste ${left} interventions à venir : retirez-les si elles n’ont plus lieu.`);
    if (s === 'done' && s !== r.status && this.notify()) list.push('L’e-mail au client contiendra aussi l’invitation à laisser un avis.');
    return list;
  });
  /** Example message for the chosen status */
  protected readonly notePlaceholder = computed(() => NOTE_EXAMPLE[this.newStatus()]);

  constructor() {
    effect(() => this.load(this.id()));
    inject(DestroyRef).onDestroy(() => this.revokePhotos());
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
    this.visits.set(r.visits.map((v) => ({ at: toTunisInput(v.at), label: v.label })));
    this.autoLine = false;
    this.tried.set(false);
    this.note.set('');
  }

  /** Choosing "Planifiée" with nothing to come opens a visit line to fill in */
  protected pickStatus(s: RequestStatus): void {
    this.newStatus.set(s);
    if (s === 'scheduled' && !this.upcoming() && !this.visits().some((v) => this.badDate(v))) {
      this.addVisit();
      this.autoLine = true;
    } else if (s !== 'scheduled' && this.autoLine) {
      // Another status after all: the line opened for "Planifiée" goes, if it was left untouched
      this.autoLine = false;
      const last = this.visits().at(-1);
      if (last && !last.at && !last.partial && !last.label.trim()) this.visits.update((list) => list.slice(0, -1));
    }
  }

  protected addVisit(): void {
    this.visits.update((list) => [...list, { at: '', label: '' }]);
    // Focus the new date field once it is drawn
    setTimeout(() => document.querySelector<HTMLInputElement>('.visit:last-child input[type=datetime-local]')?.focus());
  }

  protected removeVisit(i: number): void {
    this.autoLine = false;
    this.visits.update((list) => list.filter((_, j) => j !== i));
  }

  protected setLabel(i: number, value: string): void {
    this.visits.update((list) => list.map((v, j) => (j === i ? { ...v, label: value } : v)));
  }

  /**
   * A half-typed date (one part erased while correcting it) reads as '' in the browser. It is only marked partial:
   * writing '' back into the field would erase the parts still there.
   */
  protected setDate(i: number, e: Event): void {
    const el = e.target as HTMLInputElement;
    const partial = !el.value && el.validity.badInput;
    this.visits.update((list) => list.map((v, j) => (j !== i ? v : partial ? { ...v, partial } : { ...v, at: el.value, partial: false })));
  }

  /** No full date and time in this line (empty, half typed, or not a date) */
  protected badDate(v: { at: string; partial?: boolean }): boolean {
    return !!v.partial || isNaN(fromTunisInput(v.at));
  }

  /** Same date and time as an earlier line */
  protected isDuplicate(i: number): boolean {
    const line = this.visits()[i];
    return !!line && !this.badDate(line) && this.visits().findIndex((v) => !this.badDate(v) && v.at === line.at) < i;
  }

  /** A visit more than 12 hours ago (the server's rule for "Planifiée" too) */
  protected isPast(local: string): boolean {
    const t = fromTunisInput(local);
    return !isNaN(t) && t < Date.now() - 12 * 3600e3;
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
    this.tried.set(true);
    if (this.problems().length) return;
    this.saving.set(true);
    this.saved.set(null);
    this.saveError.set(null);
    this.admin
      .update(r._id, {
        status: this.newStatus(),
        // The whole list, sent only when it changed
        visits: this.visitsChanged()
          ? this.visits()
              .map((v) => ({ at: new Date(fromTunisInput(v.at)).toISOString(), label: v.label.trim() }))
              .sort((a, b) => a.at.localeCompare(b.at))
          : undefined,
        note: this.note().trim() || undefined,
        notifyCustomer: this.notify(),
      })
      .subscribe({
        next: ({ notification, ...updated }) => {
          this.setReq(updated);
          this.saving.set(false);
          // One short line under "Enregistré": was the customer e-mailed?
          this.saved.set(
            notification === 'sent' ? 'sent' : notification === 'none' ? 'none' : notification === 'disabled' ? 'mail-off' : 'not-sent',
          );
        },
        error: (err: HttpErrorResponse) => {
          // Nothing was saved: the form keeps what was typed
          this.saving.set(false);
          // 401: the session is over, the login page opens by itself
          if (err.status === 401) return;
          // No answer (or a server fault): trying again can work. Otherwise the server refused what was sent.
          this.saveError.set(err.status === 0 || err.status >= 500 ? 'network' : 'refused');
        },
      });
  }

  protected retrySave(): void {
    this.saveError.set(null);
    this.save();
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

  protected v(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
