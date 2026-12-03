import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import { AdminRequest, AdminService, Filters, Page, Stats } from './admin.service';
import { STATUS, STATUSES, URGENCY, ago, fmtDate, machineLabel } from './admin-labels';
import { MACHINES } from '../core/content';
import { FilterOption, FilterSelect } from './filter-select';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Icon, FilterSelect],
  templateUrl: './dashboard.html',
  styleUrls: ['./admin-shell.css', './dashboard.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);
  protected readonly STATUS = STATUS;
  protected readonly STATUSES = STATUSES;
  protected readonly URGENCY = URGENCY;
  protected readonly machineLabel = machineLabel;
  protected readonly urgencyOptions: FilterOption[] = [
    { value: 'normal', label: URGENCY['normal'].label, icon: URGENCY['normal'].icon, tone: 'electric' },
    { value: 'urgent', label: URGENCY['urgent'].label, icon: URGENCY['urgent'].icon, tone: 'warning' },
    { value: 'stopped', label: URGENCY['stopped'].label, icon: URGENCY['stopped'].icon, tone: 'danger' },
  ];
  protected readonly machineOptions: FilterOption[] = MACHINES.map((m) => ({ value: m.key, label: machineLabel(m.key), icon: m.icon }));
  protected readonly ago = ago;
  protected readonly fmtDate = fmtDate;

  protected readonly stats = signal<Stats | null>(null);
  protected readonly page = signal<Page<AdminRequest> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly exportError = signal(false);
  protected readonly exporting = signal(false);
  /** Number of the latest list request: answers to older ones (slow network, fast typing) are ignored */
  private listSeq = 0;
  private statsSeq = 0;
  protected readonly filters = signal<Filters>({ status: 'open', page: 1 });
  protected readonly hover = signal<number | null>(null);
  protected readonly today = new Date().toLocaleDateString('fr-TN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // ---------- Chart geometry (requests per day, last 30 days) ----------
  protected readonly W = 720;
  protected readonly H = 200;
  protected readonly PAD = { l: 32, r: 8, t: 12, b: 26 };
  protected readonly chart = computed(() => {
    const days = this.stats()?.last30Days ?? [];
    const max = Math.max(4, ...days.map((d) => d.count));
    const niceMax = Math.ceil(max / 4) * 4;
    const innerW = this.W - this.PAD.l - this.PAD.r;
    const innerH = this.H - this.PAD.t - this.PAD.b;
    const slot = innerW / Math.max(1, days.length);
    const barW = Math.max(4, slot - 4); // 4px gap between bars
    const y = (v: number) => this.PAD.t + innerH - (v / niceMax) * innerH;
    return {
      bars: days.map((d, i) => {
        const h = (d.count / niceMax) * innerH;
        const x = this.PAD.l + i * slot + (slot - barW) / 2;
        const top = y(d.count);
        const r = Math.min(4, barW / 2, h); // 4px rounded data-end, square on the baseline
        const path = `M${x},${top + h} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${top + h} Z`;
        return { ...d, x, w: barW, y: top, h, path, slotX: this.PAD.l + i * slot, slotW: slot, label: this.dayLabel(d.date) };
      }),
      ticks: [0, niceMax / 4, niceMax / 2, (niceMax * 3) / 4, niceMax].map((v) => ({ v, y: y(v) })),
      baseline: y(0),
      total: days.reduce((a, d) => a + d.count, 0),
    };
  });

  protected readonly machineMax = computed(() => Math.max(1, ...(this.stats()?.byMachine ?? []).map((m) => m.count)));

  constructor() {
    this.load();
    // Refresh every minute while the dashboard is open
    const timer = setInterval(() => !document.hidden && this.load(true), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected load(silent = false): void {
    if (!silent) this.loading.set(true);
    const statsSeq = ++this.statsSeq;
    this.admin.stats().subscribe({
      next: (s) => statsSeq === this.statsSeq && this.stats.set(s),
      error: () => statsSeq === this.statsSeq && this.error.set(true),
    });
    const listSeq = ++this.listSeq;
    this.admin.list(this.filters()).subscribe({
      next: (p) => {
        if (listSeq !== this.listSeq) return;
        this.page.set(p);
        this.loading.set(false);
        this.error.set(false);
      },
      error: () => {
        if (listSeq !== this.listSeq) return;
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  protected setFilter(patch: Filters): void {
    this.filters.update((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));
    this.load();
  }

  private searchTimer?: ReturnType<typeof setTimeout>;
  protected search(q: string): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.setFilter({ q }), 300);
  }

  protected open(r: AdminRequest): void {
    this.router.navigate(['/admin/demandes', r._id]);
  }

  protected exportCsv(): void {
    if (this.exporting()) return;
    this.exporting.set(true);
    this.exportError.set(false);
    this.admin.exportCsv(this.filters()).subscribe({
      next: (blob) => {
        this.exporting.set(false);
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement('a'), { href: url, download: `demandes-${new Date().toISOString().slice(0, 10)}.csv` });
        a.click();
        // Revoked a little later: some browsers start the download asynchronously
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      },
      error: () => {
        this.exporting.set(false);
        this.exportError.set(true);
      },
    });
  }

  protected countFor(status: string): number {
    const s = this.stats();
    if (!s) return 0;
    if (status === 'open') return s.open;
    if (status === '') return s.total;
    return s.byStatus[status as keyof Stats['byStatus']] ?? 0;
  }

  protected statusLabel(s: string): string {
    return STATUS[s as keyof typeof STATUS]?.label ?? s;
  }

  protected hours(h: number | null): string {
    if (h === null) return '—';
    return h < 48 ? `${Math.round(h)} h` : `${(h / 24).toFixed(1)} j`;
  }

  private dayLabel(iso: string): string {
    return new Date(`${iso}T12:00:00`).toLocaleDateString('fr-TN', { day: 'numeric', month: 'short' });
  }

  protected v(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}
