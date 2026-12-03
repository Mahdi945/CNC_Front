import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Icon, IconName } from '../shared/icon';
import { AdminService, Traffic } from './admin.service';

/** One row of a ranked bar list */
export interface Rank {
  label: string;
  value: number;
  /** Text after the value, e.g. "38 %" */
  note?: string;
}

/** Ranked horizontal bars (one hue, largest first or natural order), value at the tip. */
@Component({
  selector: 'app-rank-bars',
  template: `
    @if (rows().length) {
      <ul class="hbars" role="list">
        @for (r of rows(); track r.label) {
          <li [title]="r.label + ' : ' + r.value + (r.note ? ' (' + r.note + ')' : '')">
            <span class="hb-label">{{ r.label }}</span>
            <span class="hb-track">@if (r.value > 0) { <span class="hb-fill" [style.width.%]="(r.value / max()) * 100"></span> }</span>
            <span class="hb-val"><strong>{{ r.value.toLocaleString('fr-TN') }}</strong>@if (r.note) { <small>{{ r.note }}</small> }</span>
          </li>
        }
      </ul>
    } @else {
      <p class="none">Pas encore de données.</p>
    }
  `,
  styles: `
    .hbars { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
    .hbars li { display: grid; grid-template-columns: minmax(90px, 38%) 1fr auto; align-items: center; gap: 10px; font-size: .9rem; border-radius: 6px; }
    .hbars li:hover .hb-fill { filter: brightness(1.12); }
    .hb-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-2); }
    .hb-track { height: 12px; }
    .hb-fill { display: block; height: 100%; min-width: 2px; border-radius: 0 4px 4px 0; background: var(--chart-1); transition: width .6s var(--ease), filter .15s; }
    :host-context([dir='rtl']) .hb-fill { border-radius: 4px 0 0 4px; }
    .hb-val { display: inline-flex; align-items: baseline; gap: 6px; min-width: 64px; justify-content: flex-end; font-variant-numeric: tabular-nums; }
    .hb-val small { color: var(--muted); font-size: .78rem; }
    .none { margin: 0; color: var(--muted); font-size: .9rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RankBars {
  readonly rows = input<Rank[]>([]);
  protected readonly max = computed(() => Math.max(0, ...this.rows().map((r) => r.value)));
}

// ---------- Names shown to Mongi Bey ----------

const PAGE_NAMES: Record<string, string> = {
  '/': 'Accueil',
  '/services': 'Services',
  '/a-propos': 'À propos',
  '/contact': 'Contact',
  '/demande': 'Formulaire de demande',
  '/suivi': 'Suivi de demande',
};
const SOURCE_NAMES: Record<string, string> = {
  direct: 'Accès direct',
  google: 'Google',
  bing: 'Bing',
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  whatsapp: 'WhatsApp',
  x: 'X (Twitter)',
  youtube: 'YouTube',
  duckduckgo: 'DuckDuckGo',
  yahoo: 'Yahoo',
  ia: 'Assistants IA (ChatGPT…)',
  gbp: 'Fiche Google Business',
};
const DEVICE_NAMES: Record<string, string> = { mobile: 'Téléphone', desktop: 'Ordinateur', tablet: 'Tablette' };
const LANG_NAMES: Record<string, string> = { fr: 'Français', ar: 'Arabe', en: 'Anglais' };
const FUNNEL_NAMES: Record<string, string> = {
  form: '1. Ouvre le formulaire',
  form_step2: '2. Passe à l’étape « Problème »',
  form_step3: '3. Arrive aux coordonnées',
  form_sent: '4. Envoie la demande',
};
const countryName = (code: string) => {
  if (!code) return 'Inconnu';
  try {
    return new Intl.DisplayNames(['fr'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
};

type Days = 7 | 30 | 90;

@Component({
  selector: 'app-admin-traffic',
  imports: [Icon, RankBars],
  templateUrl: './traffic.html',
  styleUrls: ['./admin-shell.css', './traffic.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrafficPage {
  private readonly admin = inject(AdminService);

  protected readonly ranges: Days[] = [7, 30, 90];
  protected readonly days = signal<Days>(30);
  protected readonly data = signal<Traffic | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly hoverDay = signal<number | null>(null);
  protected readonly hoverHour = signal<number | null>(null);
  private seq = 0;

  // ---------- KPI tiles ----------
  protected readonly tiles = computed(() => {
    const d = this.data();
    if (!d) return [];
    // Same people on both sides: counted visitors who sent the form, out of counted visitors
    const conv = d.totals.visitors ? (d.totals.sent / d.totals.visitors) * 100 : null;
    const prevConv = d.previous.visitors ? (d.previous.sent / d.previous.visitors) * 100 : null;
    const tile = (label: string, icon: IconName, value: string, now: number | null, before: number | null, hint: string, unit: '%' | 'pts' = '%') => ({
      label, icon, value, hint, delta: this.delta(now, before, unit),
    });
    return [
      tile('Visiteurs', 'users', this.n(d.totals.visitors), d.totals.visitors, d.previous.visitors, 'personnes différentes, comptées une fois par jour'),
      tile('Pages vues', 'eye', this.n(d.totals.pageViews), d.totals.pageViews, d.previous.pageViews, `${this.n(d.totals.visits)} visites`),
      tile('Demandes reçues', 'inbox', this.n(d.totals.requests), d.totals.requests, d.previous.requests, 'toutes les demandes du site'),
      tile('Taux de demande', 'trend-up', conv === null ? '—' : `${conv.toLocaleString('fr-TN', { maximumFractionDigits: 1 })} %`, conv, prevConv, 'visiteurs sur 100 qui envoient une demande', 'pts'),
    ];
  });

  // ---------- Visitors per day (columns) ----------
  protected readonly W = 1180;
  protected readonly H = 260;
  protected readonly PAD = { l: 36, r: 8, t: 14, b: 26 };
  protected readonly daily = computed(() => {
    const days = this.data()?.daily ?? [];
    const top = this.niceMax(Math.max(0, ...days.map((d) => d.visitors)));
    const innerW = this.W - this.PAD.l - this.PAD.r;
    const innerH = this.H - this.PAD.t - this.PAD.b;
    const slot = innerW / Math.max(1, days.length);
    const gap = slot > 8 ? 2 : 1;
    const barW = Math.max(2, Math.min(24, slot - gap));
    const y = (v: number) => this.PAD.t + innerH - (v / top) * innerH;
    const every = days.length <= 7 ? 1 : days.length <= 30 ? 5 : 14;
    return {
      bars: days.map((d, i) => {
        const x = this.PAD.l + i * slot + (slot - barW) / 2;
        return { ...d, x, w: barW, y: y(d.visitors), path: this.column(x, barW, y(d.visitors), y(0)), slotX: this.PAD.l + i * slot, slotW: slot,
          label: this.dayLabel(d.date), long: this.dayLabel(d.date, true), tick: i % every === 0 || i === days.length - 1 };
      }),
      ticks: [0, 0.25, 0.5, 0.75, 1].map((f) => ({ v: Math.round(top * f), y: y(top * f) })),
      baseline: y(0),
    };
  });

  // ---------- Page views by hour of the day (columns, opening hours shaded) ----------
  protected readonly HW = 520;
  protected readonly HH = 170;
  protected readonly hours = computed(() => {
    const counts = this.data()?.byHour ?? Array(24).fill(0);
    const top = this.niceMax(Math.max(0, ...counts));
    const P = { l: 30, r: 4, t: 10, b: 22 };
    const innerW = this.HW - P.l - P.r;
    const innerH = this.HH - P.t - P.b;
    const slot = innerW / 24;
    const barW = Math.min(24, slot - 2);
    const y = (v: number) => P.t + innerH - (v / top) * innerH;
    return {
      P,
      band: { x: P.l + 8 * slot, w: 12 * slot, y: P.t, h: innerH },
      bars: counts.map((c, h) => {
        const x = P.l + h * slot + (slot - barW) / 2;
        return { h, count: c, x, w: barW, y: y(c), path: this.column(x, barW, y(c), y(0)), slotX: P.l + h * slot, slotW: slot };
      }),
      ticks: [0, 0.5, 1].map((f) => ({ v: Math.round(top * f), y: y(top * f) })),
      baseline: y(0),
    };
  });

  // ---------- Ranked lists ----------
  protected readonly pages = computed<Rank[]>(() =>
    (this.data()?.pages ?? []).map((p) => ({ label: PAGE_NAMES[p.path] ?? p.path, value: p.views, note: `${this.n(p.visitors)} vis.` })),
  );
  protected readonly sources = computed<Rank[]>(() => this.withShare(this.data()?.sources ?? [], (k) => SOURCE_NAMES[k] ?? k));
  protected readonly countries = computed<Rank[]>(() => this.withShare(this.data()?.countries ?? [], countryName));
  protected readonly devices = computed<Rank[]>(() => this.withShare(this.data()?.devices ?? [], (k) => DEVICE_NAMES[k] ?? k));
  protected readonly languages = computed<Rank[]>(() => this.withShare(this.data()?.languages ?? [], (k) => LANG_NAMES[k] ?? (k || 'Autre')));
  protected readonly funnel = computed<Rank[]>(() => {
    const f = this.data()?.funnel ?? [];
    const first = f[0]?.visitors ?? 0;
    // Natural order (the steps), not sorted
    return f.map((s) => ({ label: FUNNEL_NAMES[s.step], value: s.visitors, note: first ? `${Math.round((s.visitors / first) * 100)} %` : '' }));
  });
  protected readonly contacts = computed(() => {
    const c = this.data()?.contacts;
    if (!c) return [];
    return [
      { icon: 'phone' as IconName, label: 'Clics sur « Appeler »', value: c.call },
      { icon: 'whatsapp' as IconName, label: 'Clics sur WhatsApp', value: c.whatsapp },
      { icon: 'mail' as IconName, label: 'Clics sur l’e-mail', value: c.email },
      { icon: 'search' as IconName, label: 'Suivis de demande consultés', value: c.track },
    ];
  });
  protected readonly empty = computed(() => this.data()?.totals.pageViews === 0);

  constructor() {
    this.load();
  }

  protected setDays(d: Days): void {
    if (d === this.days()) return;
    this.days.set(d);
    this.load();
  }

  protected load(): void {
    const seq = ++this.seq;
    this.loading.set(true);
    this.admin.traffic(this.days()).subscribe({
      next: (t) => {
        if (seq !== this.seq) return;
        this.data.set(t);
        this.loading.set(false);
        this.error.set(false);
      },
      error: () => {
        if (seq !== this.seq) return;
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  protected n(v: number): string {
    return v.toLocaleString('fr-TN');
  }

  /** "+12 %" against the period before (or "+1,5 pt" for a rate); null when there is nothing to compare with */
  private delta(now: number | null, before: number | null, unit: '%' | 'pts') {
    if (now === null || before === null) return null;
    let change: number;
    let text: string;
    if (unit === 'pts') {
      change = now - before;
      text = `${change > 0 ? '+' : ''}${change.toLocaleString('fr-TN', { maximumFractionDigits: 1 })} pt`;
    } else {
      if (!before) return null;
      change = ((now - before) / before) * 100;
      text = `${change > 0 ? '+' : ''}${Math.round(change)} %`;
    }
    const dir: 'up' | 'down' | 'flat' = Math.abs(change) < 0.5 ? 'flat' : change > 0 ? 'up' : 'down';
    return { text, dir };
  }

  private withShare(rows: { key: string; count: number }[], name: (k: string) => string): Rank[] {
    const total = rows.reduce((a, r) => a + r.count, 0);
    return rows.map((r) => ({ label: name(r.key), value: r.count, note: total ? `${Math.round((r.count / total) * 100)} %` : '' }));
  }

  /** Round the top of the scale up to a clean number (4 equal steps) */
  private niceMax(max: number): number {
    if (max <= 4) return 4;
    const step = Math.pow(10, Math.floor(Math.log10(max / 4)));
    const nice = [1, 2, 2.5, 5, 10].map((m) => m * step).find((s) => s * 4 >= max) ?? 10 * step;
    return nice * 4;
  }

  /** Column with a 4px rounded top, square on the baseline */
  private column(x: number, w: number, top: number, base: number): string {
    const h = base - top;
    if (h <= 0) return '';
    const r = Math.min(4, w / 2, h);
    return `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${base} Z`;
  }

  private dayLabel(iso: string, long = false): string {
    return new Date(`${iso}T12:00:00`).toLocaleDateString('fr-TN', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' });
  }
}
