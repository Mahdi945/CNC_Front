import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import { Stars } from '../shared/stars';
import { Modal } from '../shared/modal';
import { AdminReview, AdminService, ReviewStatus } from './admin.service';
import { LANG_LABEL, ago, fmtDate, machineLabel } from './admin-labels';

const TABS: { status: ReviewStatus | ''; label: string }[] = [
  { status: 'pending', label: 'À relire' },
  { status: 'approved', label: 'Publiés' },
  { status: 'hidden', label: 'Masqués' },
  { status: '', label: 'Tous' },
];

/** Customer reviews: Mongi Bey publishes or hides each one before it appears on the website. */
@Component({
  selector: 'app-admin-reviews',
  imports: [RouterLink, Icon, Stars, Modal],
  template: `
    <div class="head">
      <div>
        <h1 class="h2">Avis clients</h1>
        <p class="muted">Un client peut laisser un avis depuis la page « Suivre ma demande », une fois l’intervention terminée. Rien n’apparaît sur le site avant que vous cliquiez sur « Publier ».</p>
      </div>
      <a class="btn btn--sm" href="/fr#avis" target="_blank"><app-icon name="external" />Voir sur le site</a>
    </div>

    <div class="tabs" role="tablist">
      @for (tab of tabs; track tab.status) {
        <button type="button" role="tab" class="tab" [class.on]="status() === tab.status" [attr.aria-selected]="status() === tab.status" (click)="show(tab.status)">
          {{ tab.label }}
          @if (tab.status) { <span class="n">{{ counts()[tab.status] }}</span> }
        </button>
      }
    </div>

    @if (error()) {
      <div class="alert" role="alert"><app-icon name="alert" /><span>{{ error() }}</span></div>
    }

    @if (items(); as list) {
      @if (list.length) {
        <ul class="list" [class.busy]="loading()">
          @for (r of list; track r._id) {
            <li class="panel rv" [attr.data-s]="r.status">
              <div class="rv-top">
                <app-stars [value]="r.rating" [label]="r.rating + ' étoiles sur 5'" style="--star-size: 20px" />
                <span class="badge" [attr.data-r]="r.status">{{ statusLabel[r.status] }}</span>
                <span class="muted when" [title]="fmtDate(r.createdAt)">{{ ago(r.createdAt) }}</span>
              </div>
              @if (r.comment) {
                <p class="comment" [attr.dir]="dirOf(r.comment)">{{ r.comment }}</p>
              } @else {
                <p class="comment muted">(note sans commentaire)</p>
              }
              <p class="meta">
                <strong [attr.dir]="dirOf(r.name)">{{ r.name }}</strong>
                <span class="muted">&nbsp;· {{ metaLine(r) }}</span>
              </p>
              <p class="meta small">
                @if (r.request) {
                  <a [routerLink]="['/admin/demandes', r.request._id]"><span class="mono">{{ r.trackingCode }}</span> · {{ r.request.company }}</a>
                } @else {
                  <span class="muted"><span class="mono">{{ r.trackingCode }}</span> · demande supprimée</span>
                }
              </p>
              <div class="actions">
                @if (r.status !== 'approved') {
                  <button type="button" class="btn btn--sm btn--primary" [disabled]="busy() === r._id" (click)="setStatus(r, 'approved')"><app-icon name="check" />Publier</button>
                }
                @if (r.status !== 'hidden') {
                  <button type="button" class="btn btn--sm" [disabled]="busy() === r._id" (click)="setStatus(r, 'hidden')"><app-icon name="eye-off" />Masquer</button>
                }
                <button type="button" class="btn btn--sm danger" [disabled]="busy() === r._id" (click)="toDelete.set(r)"><app-icon name="trash" />Supprimer</button>
              </div>
            </li>
          }
        </ul>
      } @else {
        <div class="panel empty"><app-icon name="star" /><span>{{ status() === 'pending' ? 'Aucun avis à relire.' : 'Aucun avis ici pour le moment.' }}</span></div>
      }
    } @else if (loading()) {
      <div class="panel empty"><app-icon name="loader" class="spin" /><span>Chargement…</span></div>
    }

    <app-modal [open]="!!toDelete()" tone="danger" title="Supprimer cet avis ?" (closed)="toDelete.set(null)">
      <p>L’avis de <strong>{{ toDelete()?.name }}</strong> sera effacé. Le client pourra en laisser un nouveau depuis le suivi de sa demande.</p>
      <p class="muted small">Pour simplement le retirer du site, utilisez plutôt « Masquer ».</p>
      <div actions>
        <button type="button" class="btn" (click)="toDelete.set(null)">Annuler</button>
        <button type="button" class="btn btn--danger" [disabled]="!!busy()" (click)="remove()"><app-icon name="trash" />Supprimer</button>
      </div>
    </app-modal>
  `,
  styleUrls: ['./admin-shell.css'],
  styles: `
    .head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
    .head p { max-width: 720px; margin: 6px 0 0; }
    .tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 16px; }
    .tab { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border: 1px solid var(--border); border-radius: 10px;
      background: var(--surface); color: var(--text-2); font: inherit; font-weight: 600; cursor: pointer; }
    .tab:hover { color: var(--text); }
    .tab.on { border-color: var(--accent); color: var(--text); background: var(--accent-soft); }
    .tab .n { min-width: 22px; padding: 1px 7px; border-radius: 99px; background: var(--surface-2); font-size: .78rem; text-align: center; }
    .alert { margin-bottom: 16px; }
    .list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(420px, 100%), 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; transition: opacity .2s; }
    .list.busy { opacity: .6; }
    .rv { display: grid; gap: 10px; align-content: start; }
    .rv[data-s='pending'] { border-color: color-mix(in srgb, var(--accent) 55%, var(--border)); }
    .rv-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .when { margin-inline-start: auto; font-size: .85rem; }
    .badge[data-r='pending'] { --c: var(--accent); }
    .badge[data-r='approved'] { --c: var(--success); }
    .badge[data-r='hidden'] { --c: var(--muted); }
    .comment { margin: 0; white-space: pre-line; line-height: 1.6; overflow-wrap: anywhere; }
    .meta { margin: 0; overflow-wrap: anywhere; }
    .meta a { color: var(--accent); }
    .small { font-size: .88rem; }
    .mono { font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
    .danger { color: var(--danger); }
    .btn--danger { background: var(--danger); border-color: var(--danger); color: #fff; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsPage {
  private readonly admin = inject(AdminService);
  protected readonly tabs = TABS;
  protected readonly statusLabel: Record<ReviewStatus, string> = { pending: 'À relire', approved: 'Publié', hidden: 'Masqué' };
  protected readonly fmtDate = fmtDate;
  protected readonly ago = ago;

  protected readonly status = signal<ReviewStatus | ''>('pending');
  protected readonly items = signal<AdminReview[] | null>(null);
  protected readonly counts = signal<Record<ReviewStatus, number>>({ pending: 0, approved: 0, hidden: 0 });
  protected readonly loading = signal(false);
  protected readonly busy = signal<string | null>(null);
  protected readonly error = signal('');
  protected readonly toDelete = signal<AdminReview | null>(null);
  private seq = 0;

  constructor() {
    this.load();
  }

  protected show(status: ReviewStatus | ''): void {
    this.status.set(status);
    this.load();
  }

  private load(): void {
    const seq = ++this.seq;
    this.loading.set(true);
    this.admin.reviews(this.status() || undefined).subscribe({
      next: (r) => {
        if (seq !== this.seq) return;
        this.items.set(r.items);
        this.counts.set(r.counts);
        this.loading.set(false);
        this.error.set('');
      },
      error: () => {
        if (seq !== this.seq) return;
        this.loading.set(false);
        this.error.set('Impossible de charger les avis. Vérifiez votre connexion et réessayez.');
      },
    });
  }

  protected setStatus(r: AdminReview, status: ReviewStatus): void {
    this.busy.set(r._id);
    this.admin.setReviewStatus(r._id, status).subscribe({
      next: () => {
        this.busy.set(null);
        this.load();
      },
      error: () => {
        this.busy.set(null);
        this.error.set('La modification n’a pas pu être enregistrée. Réessayez.');
      },
    });
  }

  protected remove(): void {
    const r = this.toDelete();
    if (!r) return;
    this.busy.set(r._id);
    this.admin.deleteReview(r._id).subscribe({
      next: () => {
        this.busy.set(null);
        this.toDelete.set(null);
        this.load();
      },
      error: () => {
        this.busy.set(null);
        this.toDelete.set(null);
        this.error.set('La suppression a échoué. Réessayez.');
      },
    });
  }

  protected metaLine(r: AdminReview): string {
    return [r.city, machineLabel(r.machineCategory), LANG_LABEL[r.language]].filter(Boolean).join(' · ');
  }

  protected dirOf(text: string): 'rtl' | 'ltr' {
    return /[؀-ۿ]/.test(text) ? 'rtl' : 'ltr';
  }
}
