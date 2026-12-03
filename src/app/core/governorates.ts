/** The 24 governorates of Tunisia. "fr" is the value sent to the server (same list in CNC_Back/models/constants.js). */
export interface Governorate {
  fr: string;
  en: string;
  ar: string;
  /** Main town, to search near it first */
  lat: number;
  lng: number;
}

export const GOVERNORATES: readonly Governorate[] = [
  { fr: 'Ariana', en: 'Ariana', ar: 'أريانة', lat: 36.862, lng: 10.195 },
  { fr: 'Béja', en: 'Beja', ar: 'باجة', lat: 36.725, lng: 9.182 },
  { fr: 'Ben Arous', en: 'Ben Arous', ar: 'بن عروس', lat: 36.747, lng: 10.232 },
  { fr: 'Bizerte', en: 'Bizerte', ar: 'بنزرت', lat: 37.274, lng: 9.874 },
  { fr: 'Gabès', en: 'Gabes', ar: 'قابس', lat: 33.881, lng: 10.098 },
  { fr: 'Gafsa', en: 'Gafsa', ar: 'قفصة', lat: 34.425, lng: 8.784 },
  { fr: 'Jendouba', en: 'Jendouba', ar: 'جندوبة', lat: 36.501, lng: 8.78 },
  { fr: 'Kairouan', en: 'Kairouan', ar: 'القيروان', lat: 35.678, lng: 10.096 },
  { fr: 'Kasserine', en: 'Kasserine', ar: 'القصرين', lat: 35.168, lng: 8.836 },
  { fr: 'Kébili', en: 'Kebili', ar: 'قبلي', lat: 33.705, lng: 8.969 },
  { fr: 'Le Kef', en: 'Kef', ar: 'الكاف', lat: 36.175, lng: 8.705 },
  { fr: 'Mahdia', en: 'Mahdia', ar: 'المهدية', lat: 35.504, lng: 11.062 },
  { fr: 'La Manouba', en: 'Manouba', ar: 'منوبة', lat: 36.808, lng: 10.097 },
  { fr: 'Médenine', en: 'Medenine', ar: 'مدنين', lat: 33.355, lng: 10.505 },
  { fr: 'Monastir', en: 'Monastir', ar: 'المنستير', lat: 35.778, lng: 10.826 },
  { fr: 'Nabeul', en: 'Nabeul', ar: 'نابل', lat: 36.456, lng: 10.737 },
  { fr: 'Sfax', en: 'Sfax', ar: 'صفاقس', lat: 34.74, lng: 10.76 },
  { fr: 'Sidi Bouzid', en: 'Sidi Bouzid', ar: 'سيدي بوزيد', lat: 35.038, lng: 9.484 },
  { fr: 'Siliana', en: 'Siliana', ar: 'سليانة', lat: 36.085, lng: 9.371 },
  { fr: 'Sousse', en: 'Sousse', ar: 'سوسة', lat: 35.826, lng: 10.637 },
  { fr: 'Tataouine', en: 'Tataouine', ar: 'تطاوين', lat: 32.93, lng: 10.451 },
  { fr: 'Tozeur', en: 'Tozeur', ar: 'توزر', lat: 33.92, lng: 8.134 },
  { fr: 'Tunis', en: 'Tunis', ar: 'تونس', lat: 36.806, lng: 10.181 },
  { fr: 'Zaghouan', en: 'Zaghouan', ar: 'زغوان', lat: 36.403, lng: 10.143 },
];

/** "Gouvernorat de Béja", "Gouvernorat Le Kef", "La Manouba"… -> "beja", "kef", "manouba" */
export function governorateKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^gouvernorat\s+(de\s+|d')?/, '')
    .replace(/^(le|la|l')\s*/, '')
    .replace(/[^a-z]/g, '');
}
