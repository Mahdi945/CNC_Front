/** The 24 governorates of Tunisia. "fr" is the value sent to the server (same list in CNC_Back/models/constants.js). */
export interface Governorate {
  fr: string;
  en: string;
  ar: string;
}

export const GOVERNORATES: readonly Governorate[] = [
  { fr: 'Ariana', en: 'Ariana', ar: 'أريانة' },
  { fr: 'Béja', en: 'Beja', ar: 'باجة' },
  { fr: 'Ben Arous', en: 'Ben Arous', ar: 'بن عروس' },
  { fr: 'Bizerte', en: 'Bizerte', ar: 'بنزرت' },
  { fr: 'Gabès', en: 'Gabes', ar: 'قابس' },
  { fr: 'Gafsa', en: 'Gafsa', ar: 'قفصة' },
  { fr: 'Jendouba', en: 'Jendouba', ar: 'جندوبة' },
  { fr: 'Kairouan', en: 'Kairouan', ar: 'القيروان' },
  { fr: 'Kasserine', en: 'Kasserine', ar: 'القصرين' },
  { fr: 'Kébili', en: 'Kebili', ar: 'قبلي' },
  { fr: 'Le Kef', en: 'Kef', ar: 'الكاف' },
  { fr: 'Mahdia', en: 'Mahdia', ar: 'المهدية' },
  { fr: 'La Manouba', en: 'Manouba', ar: 'منوبة' },
  { fr: 'Médenine', en: 'Medenine', ar: 'مدنين' },
  { fr: 'Monastir', en: 'Monastir', ar: 'المنستير' },
  { fr: 'Nabeul', en: 'Nabeul', ar: 'نابل' },
  { fr: 'Sfax', en: 'Sfax', ar: 'صفاقس' },
  { fr: 'Sidi Bouzid', en: 'Sidi Bouzid', ar: 'سيدي بوزيد' },
  { fr: 'Siliana', en: 'Siliana', ar: 'سليانة' },
  { fr: 'Sousse', en: 'Sousse', ar: 'سوسة' },
  { fr: 'Tataouine', en: 'Tataouine', ar: 'تطاوين' },
  { fr: 'Tozeur', en: 'Tozeur', ar: 'توزر' },
  { fr: 'Tunis', en: 'Tunis', ar: 'تونس' },
  { fr: 'Zaghouan', en: 'Zaghouan', ar: 'زغوان' },
];
