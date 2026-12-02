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
export const STATUSES = Object.keys(STATUS) as RequestStatus[];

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

export const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'à l’instant';
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'hier' : `il y a ${d} jours`;
};
