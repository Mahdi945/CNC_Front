import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import { RequestStatus } from '../core/api.service';
import { AdminRequest, AdminService } from './admin.service';
import { LANG_LABEL, STATUS, STATUSES, URGENCY, fmtDate, machineLabel, typeLabel } from './admin-labels';

@Component({
  selector: 'app-request-detail',
  imports: [RouterLink, Icon],
  templateUrl: './request-detail.html',
  styleUrls: ['./admin-shell.css', './request-detail.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestDetail {
  /** Route parameter /admin/demandes/:id */
  readonly id = input.required<string>();

  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);
  protected readonly STATUS = STATUS;
  protected readonly STATUSES = STATUSES;
  protected readonly URGENCY = URGENCY;
  protected readonly LANG_LABEL = LANG_LABEL;
  protected readonly machineLabel = machineLabel;
  protected readonly typeLabel = typeLabel;
  protected readonly fmtDate = fmtDate;

  protected readonly req = signal<AdminRequest | null>(null);
  protected readonly notFound = signal(false);
  protected readonly photoUrls = signal<string[]>([]);
  protected readonly zoom = signal<number | null>(null);

  // Status update form
  protected readonly newStatus = signal<RequestStatus>('new');
  protected readonly scheduledAt = signal('');
  protected readonly note = signal('');
  protected readonly notify = signal(true);
  protected readonly saving = signal(false);
  protected readonly saved = signal('');
  // Private notes
  protected readonly notes = signal('');
  protected readonly notesSaved = signal(true);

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
  protected readonly changed = computed(() => {
    const r = this.req();
    return !!r && (this.newStatus() !== r.status || !!this.note().trim() || this.scheduledAt() !== this.toLocalInput(r.scheduledAt));
  });

  constructor() {
    effect(() => this.load(this.id()));
    inject(DestroyRef).onDestroy(() => this.photoUrls().forEach((u) => URL.revokeObjectURL(u)));
  }

  private load(id: string): void {
    this.admin.get(id).subscribe({
      next: (r) => {
        this.setReq(r);
        this.loadPhotos(r);
      },
      error: () => this.notFound.set(true),
    });
  }

  private setReq(r: AdminRequest): void {
    this.req.set(r);
    this.newStatus.set(r.status);
    this.scheduledAt.set(this.toLocalInput(r.scheduledAt));
    this.notes.set(r.adminNotes);
    this.notesSaved.set(true);
    this.note.set('');
  }

  private loadPhotos(r: AdminRequest): void {
    this.photoUrls().forEach((u) => URL.revokeObjectURL(u));
    this.photoUrls.set([]);
    r.photos.forEach((p, i) =>
      this.admin.photo(p.fileId).subscribe((blob) => {
        const urls = [...this.photoUrls()];
        urls[i] = URL.createObjectURL(blob);
        this.photoUrls.set(urls);
      }),
    );
  }

  protected save(): void {
    const r = this.req();
    if (!r) return;
    this.saving.set(true);
    const scheduled = this.scheduledAt() ? new Date(this.scheduledAt()).toISOString() : null;
    this.admin
      .update(r._id, {
        status: this.newStatus(),
        scheduledAt: this.newStatus() === 'scheduled' || scheduled ? scheduled : undefined,
        note: this.note().trim() || undefined,
        notifyCustomer: this.notify(),
      })
      .subscribe({
        next: (updated) => {
          this.setReq(updated);
          this.saving.set(false);
          this.saved.set(this.notify() ? 'Enregistré — le client a été prévenu par e-mail.' : 'Enregistré.');
          setTimeout(() => this.saved.set(''), 4000);
        },
        error: () => {
          this.saving.set(false);
          this.saved.set('Erreur : la modification n’a pas été enregistrée.');
        },
      });
  }

  protected saveNotes(): void {
    const r = this.req();
    if (!r || this.notesSaved()) return;
    this.admin.update(r._id, { adminNotes: this.notes() }).subscribe(() => this.notesSaved.set(true));
  }

  protected remove(): void {
    const r = this.req();
    if (!r || !confirm(`Supprimer définitivement la demande ${r.trackingCode} et ses photos ?`)) return;
    this.admin.remove(r._id).subscribe(() => this.router.navigate(['/admin']));
  }

  protected zoomStep(step: number): void {
    const n = this.photoUrls().length;
    this.zoom.update((z) => (z === null ? null : (z + step + n) % n));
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
