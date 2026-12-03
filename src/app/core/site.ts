/**
 * Company information used everywhere on the site (header, footer, SEO, structured data).
 * Change it here once and the whole website follows.
 */
export const SITE = {
  /** Public address of the website, without trailing slash. Change it when you have your own domain. */
  url: 'https://cnc-service-tunisie.vercel.app',
  name: 'CNC Service',
  owner: 'Mongi Bey',
  /** One number for calls and WhatsApp */
  phoneDisplay: '+216 99 209 018',
  phone: '+21699209018',
  whatsapp: '21699209018',
  email: 'cncservice.tu@gmail.com',
  address: {
    street: 'Bir El Bey',
    locality: 'Hammam Lif',
    region: 'Ben Arous',
    /** Centre of Bir El Bey (OpenStreetMap). Replace with the workshop's exact point if wanted. */
    geo: { lat: 36.7106, lng: 10.3738 },
    country: 'TN',
  },
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Bir+El+Bey+Hammam+Lif+Ben+Arous+Tunisie',
  mapsEmbed: 'https://www.google.com/maps?q=Bir+El+Bey,+Hammam+Lif,+Ben+Arous,+Tunisie&z=13&output=embed',
  social: {
    linkedin: 'https://www.linkedin.com/in/cnc-tunisie-b411b5b9/',
    facebook: 'https://www.facebook.com/maintenance.tn/',
  },
  experienceYears: 20,
  /** Opening hours (Tunisia time). Days: 1 = Monday … 6 = Saturday. */
  hours: { days: [1, 2, 3, 4, 5, 6], opens: '08:00', closes: '20:00' },
} as const;

/** Is the workshop open at this moment (Tunisia time)? */
export function openNow(now = new Date()): boolean {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Tunis', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  const time = `${get('hour')}:${get('minute')}`;
  return (SITE.hours.days as readonly number[]).includes(day) && time >= SITE.hours.opens && time < SITE.hours.closes;
}

/** Main cities where Mongi Bey works on site (all of Tunisia); used in Google's structured data */
export const SERVICE_AREA = ['Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul', 'Zaghouan', 'Bizerte', 'Béja', 'Sousse', 'Monastir', 'Mahdia', 'Sfax', 'Kairouan', 'Gabès'] as const;

export const LANGS = ['fr', 'ar', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'fr';

export const isLang = (value: unknown): value is Lang => LANGS.includes(value as Lang);

/** Each language's name in that language (language menu); kept here so the menu needs no dictionary download */
export const LANG_NAMES: Record<Lang, string> = { fr: 'Français', ar: 'العربية', en: 'English' };

/** Public pages: route path (after /:lang) and the key of their SEO texts. Also used for the sitemap. */
export const PAGES = [
  { path: '', key: 'home' },
  { path: 'services', key: 'services' },
  { path: 'a-propos', key: 'about' },
  { path: 'contact', key: 'contact' },
  { path: 'demande', key: 'request' },
  { path: 'suivi', key: 'track' },
] as const;
export type PageKey = (typeof PAGES)[number]['key'] | 'notFound';
