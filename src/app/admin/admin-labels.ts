import type { RequestStatus } from '../core/api.service';
import type { IconName } from '../shared/icon';
import { fr } from '../core/i18n/fr';

/** French labels used in the admin area (the dashboard is for Mongi Bey, in French). */
export const STATUS: Record<RequestStatus, { label: string; icon: IconName }> = {
  new: { label: 'Nouvelle', icon: 'inbox' },
  scheduled: { label: 'Planifiée', icon: 'calendar-clock' },
  in_progress: { label: 'En cours', icon: 'wrench' },
  waiting_parts: { label: 'Attente pièces', icon: 'package' },
  done: { label: 'Terminée', icon: 'circle-check' },
  cancelled: { label: 'Annulée', icon: 'ban' },
};
/** Statuses that can be chosen. Not 'new': a request starts "in progress" (old history entries still read "Nouvelle"). */
export const STATUSES = (Object.keys(STATUS) as RequestStatus[]).filter((s) => s !== 'new');

export const URGENCY: Record<string, { label: string; icon: IconName }> = {
  normal: { label: 'Normale', icon: 'clock' },
  urgent: { label: 'Urgente', icon: 'alert' },
  stopped: { label: 'Production à l’arrêt', icon: 'alert' },
};

export const machineLabel = (key: string) => (fr.machines as Record<string, { name: string }>)[key]?.name ?? key;
export const typeLabel = (key: string) => (fr.request.types as Record<string, string>)[key] ?? key;
export const LANG_LABEL: Record<string, string> = { fr: 'Français', ar: 'Arabe', en: 'Anglais' };

export const fmtDate = (iso: string | null | undefined, time = true) =>
  iso
    ? new Date(iso).toLocaleString('fr-TN', { dateStyle: 'medium', ...(time ? { timeStyle: 'short', hourCycle: 'h23' } : {}), timeZone: 'Africa/Tunis' })
    : '—';

/** Wall-clock time in Tunisia at instant t, written as if it were UTC (minute precision) */
const TUNIS_PARTS = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const tunisWall = (t: number) => {
  const p = Object.fromEntries(TUNIS_PARTS.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return { y: p['year'], mo: p['month'], d: p['day'], h: p['hour'], mi: p['minute'] };
};

/** ISO date -> value for <input type="datetime-local">, in Tunisia's time whatever the computer's own zone */
export const toTunisInput = (iso: string): string => {
  const w = tunisWall(new Date(iso).getTime());
  return `${w.y}-${w.mo}-${w.d}T${w.h}:${w.mi}`;
};

/** Value of <input type="datetime-local"> read as Tunisia's time -> timestamp; NaN when it is not a full date */
export const fromTunisInput = (local: string): number => {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return NaN;
  const asUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  // Offset of Tunisia at that moment (UTC+1 today), from the browser's time-zone data
  const offset = (t: number) => {
    const w = tunisWall(t);
    return Date.UTC(+w.y, +w.mo - 1, +w.d, +w.h, +w.mi) - Math.floor(t / 60e3) * 60e3;
  };
  return asUtc - offset(asUtc - offset(asUtc));
};

export const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'à l’instant';
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'hier' : `il y a ${d} jours`;
};
