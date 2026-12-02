import type { IconName } from '../shared/icon';
import type { Dict } from './i18n/fr';

export type ServiceKey = keyof Dict['services'];
export type MachineKey = keyof Dict['machines'];

/** Order, icon and photo of each service (texts are in the dictionaries). */
export const SERVICES: { key: ServiceKey; icon: IconName; image: string; requestType: string }[] = [
  { key: 'repair', icon: 'stethoscope', image: 'work-drive-boards', requestType: 'repair' },
  { key: 'maintenance', icon: 'shield', image: 'work-cabinet-wiring', requestType: 'maintenance' },
  { key: 'installation', icon: 'truck', image: 'work-cnc-lathes', requestType: 'installation' },
  { key: 'programming', icon: 'cpu', image: 'work-control-panel', requestType: 'programming' },
  { key: 'parameters', icon: 'sliders', image: 'work-control-panel-old', requestType: 'programming' },
  { key: 'retrofit', icon: 'refresh', image: 'work-machining-center', requestType: 'retrofit' },
  { key: 'training', icon: 'graduation', image: 'workshop-mongi-bey', requestType: 'training' },
];

/** Machine families — same keys as the backend's machineCategory. */
export const MACHINES: { key: MachineKey; icon: IconName }[] = [
  { key: 'cnc_lathe', icon: 'lathe' },
  { key: 'cnc_milling', icon: 'drill' },
  { key: 'machining_center', icon: 'cog' },
  { key: 'cnc_router', icon: 'router' },
  { key: 'laser_plasma', icon: 'zap' },
  { key: 'press', icon: 'press' },
  { key: 'injection', icon: 'flame' },
  { key: 'production_line', icon: 'workflow' },
  { key: 'other', icon: 'factory' },
];

export type GalleryCategory = 'electrical' | 'controls' | 'machines' | 'workshop';

export interface Photo {
  /** Base name of the files in public/images (name-480.webp, name-960.webp, name-1600.webp) */
  name: string;
  /** Available widths */
  widths: number[];
  /** Width / height */
  ratio: number;
  category: GalleryCategory;
}

/** Real photos of interventions (captions are in the dictionaries: gallery.captions). */
export const WORK_PHOTOS: Photo[] = [
  { name: 'work-drive-boards', widths: [480, 960, 1600], ratio: 16 / 9, category: 'electrical' },
  { name: 'workshop-mongi-bey', widths: [480, 960], ratio: 4 / 3, category: 'workshop' },
  { name: 'work-cnc-lathes', widths: [480, 960, 1600], ratio: 16 / 9, category: 'machines' },
  { name: 'work-servo-drives', widths: [480, 960, 1600], ratio: 3 / 4, category: 'electrical' },
  { name: 'work-control-panel', widths: [480, 960, 1600], ratio: 16 / 9, category: 'controls' },
  { name: 'work-cabinet-wiring', widths: [480, 960, 1600], ratio: 16 / 9, category: 'electrical' },
  { name: 'work-machining-center', widths: [480, 960], ratio: 3 / 4, category: 'machines' },
  { name: 'work-terminal-blocks', widths: [480, 960, 1600], ratio: 9 / 16, category: 'electrical' },
  { name: 'work-control-panel-old', widths: [250], ratio: 1, category: 'controls' },
  { name: 'machine-cnc-router', widths: [480], ratio: 3 / 2, category: 'machines' },
];

/** srcset for a photo, e.g. "/images/x-480.webp 480w, /images/x-960.webp 960w" */
export const srcset = (p: Photo) => p.widths.map((w) => `/images/${p.name}-${w}.webp ${w}w`).join(', ');
export const src = (p: Photo, max = 960) => {
  const w = [...p.widths].reverse().find((x) => x <= max) ?? p.widths[0];
  return `/images/${p.name}-${w}.webp`;
};
export const photo = (name: string) => WORK_PHOTOS.find((p) => p.name === name)!;
