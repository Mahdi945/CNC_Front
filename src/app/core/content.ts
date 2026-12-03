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
  { key: 'parameters', icon: 'sliders', image: 'stock-cnc-control-panel', requestType: 'programming' },
  { key: 'retrofit', icon: 'refresh', image: 'work-machining-center', requestType: 'retrofit' },
  { key: 'training', icon: 'graduation', image: 'stock-milling-dro', requestType: 'training' },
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

/**
 * CNC controls Mongi Bey works on (brand names written as plain text: no logo files).
 * key: value of /demande?controller=… ; label: what the request form's "control" field is filled with.
 */
export const CONTROLLERS = [
  { key: 'fanuc', label: 'Fanuc' },
  { key: 'siemens', label: 'Siemens Sinumerik' },
  { key: 'heidenhain', label: 'Heidenhain' },
  { key: 'mitsubishi', label: 'Mitsubishi' },
  { key: 'fagor', label: 'Fagor' },
  { key: 'num', label: 'NUM' },
] as const;

export type GalleryCategory = 'electrical' | 'controls' | 'machines' | 'workshop';

export interface Photo {
  /** Base name of the files in public/images (name-480.webp, name-960.webp, name-1600.webp) */
  name: string;
  /** Available widths */
  widths: number[];
  /** Width / height */
  ratio: number;
  category: GalleryCategory;
  /** Set for illustration photos that are not ours (license requires the credit to be shown) */
  credit?: { author: string; license: string; url: string };
}

/** Real photos of interventions (captions are in the dictionaries: gallery.captions). */
export const WORK_PHOTOS: Photo[] = [
  { name: 'work-drive-boards', widths: [480, 960, 1600], ratio: 16 / 9, category: 'electrical' },
  { name: 'work-electronics-bench', widths: [480, 960], ratio: 4 / 3, category: 'workshop' },
  { name: 'work-cnc-lathes', widths: [480, 960, 1600], ratio: 16 / 9, category: 'machines' },
  { name: 'work-servo-drives', widths: [480, 960, 1600], ratio: 3 / 4, category: 'electrical' },
  { name: 'work-control-panel', widths: [480, 960, 1600], ratio: 16 / 9, category: 'controls' },
  { name: 'work-cabinet-wiring', widths: [480, 960, 1600], ratio: 16 / 9, category: 'electrical' },
  { name: 'work-machining-center', widths: [480, 960], ratio: 3 / 4, category: 'machines' },
  { name: 'work-terminal-blocks', widths: [480, 960, 1600], ratio: 9 / 16, category: 'electrical' },
  { name: 'work-control-panel-old', widths: [250], ratio: 1, category: 'controls' },
  { name: 'machine-cnc-router', widths: [480], ratio: 3 / 2, category: 'machines' },
];

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(' ', '_'))}`;

/**
 * Illustration photos of the machine families we service, from Wikimedia Commons (free licenses).
 * Shown separately from WORK_PHOTOS, always with their credit: they are not photos of our interventions.
 */
export const MACHINE_PHOTOS: Photo[] = [
  { name: 'stock-machining-center-robot', widths: [480, 960, 1600], ratio: 1.419, category: 'machines',
    credit: { author: 'EGU-Metall', license: 'CC BY-SA 3.0', url: commons('EGU-Metall CNC-Fräsen mit Roboterautomatisierung.jpg') } },
  { name: 'stock-milling-spindle', widths: [480, 960, 1600], ratio: 1.5, category: 'machines',
    credit: { author: 'Impressionmanufacturer', license: 'CC BY-SA 4.0', url: commons('CNC milling machine.jpg') } },
  { name: 'stock-cnc-turning-center', widths: [480, 960, 1600], ratio: 1.333, category: 'machines',
    credit: { author: 'Nathaniel C. Sheetz', license: 'CC BY-SA 3.0', url: commons('Small CNC Turning Center.jpg') } },
  { name: 'stock-laser-head', widths: [480, 960, 1600], ratio: 1.5, category: 'machines',
    credit: { author: 'Adaeuper', license: 'CC BY-SA 4.0', url: commons('Laser CNC Cutting Head.jpg') } },
  { name: 'stock-machining-center-dmu', widths: [480, 960, 1600], ratio: 1.288, category: 'machines',
    credit: { author: 'Graibeard', license: 'CC BY-SA 2.0', url: commons('DeckelMaho-DMU50e-MachiningCenter.jpg') } },
  { name: 'stock-cnc-control-panel', widths: [480, 960, 1600], ratio: 0.75, category: 'controls',
    credit: { author: 'Godhatessonny', license: 'CC0', url: commons('FANUC CNC Simulator.jpeg') } },
  { name: 'stock-laser-cutting-machine', widths: [480, 960, 1600], ratio: 1.333, category: 'machines',
    credit: { author: 'S zillayali', license: 'CC BY 3.0', url: commons('CNC Laser Cutting Machine.jpg') } },
  { name: 'stock-cnc-nesting-router', widths: [480, 960, 1600], ratio: 1.333, category: 'machines',
    credit: { author: 'ChazGoodman', license: 'CC BY-SA 4.0', url: commons('Fulcrum Acoustic Computer Numerical Control (CNC) Nesting Router.jpg') } },
  { name: 'stock-wood-machining-center', widths: [480, 960, 1600], ratio: 1.331, category: 'machines',
    credit: { author: 'Elma Verhouden', license: 'Public domain', url: commons('CNC machine.jpg') } },
  { name: 'stock-injection-molding', widths: [480, 960, 1600], ratio: 1.776, category: 'machines',
    credit: { author: 'The robotic engineer1', license: 'CC BY-SA 4.0', url: commons('Injection Molding Machine with a robot arm.jpg') } },
  { name: 'stock-milling-dro', widths: [480, 960, 1600], ratio: 1.504, category: 'controls',
    credit: { author: 'Shixart1985', license: 'CC BY 2.0', url: commons('Man working at programmable cnc machine clseup.jpg') } },
];

/** Portrait of Mongi Bey (background replaced to match the site) */
export const PORTRAIT: Photo = { name: 'mongi-bey-portrait', widths: [480, 800], ratio: 0.8, category: 'workshop' };

/** srcset for a photo, e.g. "/images/x-480.webp 480w, /images/x-960.webp 960w" */
export const srcset = (p: Photo) => p.widths.map((w) => `/images/${p.name}-${w}.webp ${w}w`).join(', ');
export const src = (p: Photo, max = 960) => {
  const w = [...p.widths].reverse().find((x) => x <= max) ?? p.widths[0];
  return `/images/${p.name}-${w}.webp`;
};
export const photo = (name: string) => [...WORK_PHOTOS, ...MACHINE_PHOTOS].find((p) => p.name === name)!;
