import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DEFAULT_LANG, Lang, LANGS, isLang } from '../site';
import { fr, type Dict } from './fr';

/**
 * French (the default language) is part of the main bundle; Arabic and English are downloaded
 * only by visitors who use them, so nobody downloads the texts of all three languages.
 */
const LOADERS: Record<Lang, () => Promise<Dict>> = {
  fr: () => Promise.resolve(fr),
  en: () => import('./en').then((m) => m.en),
  ar: () => import('./ar').then((m) => m.ar),
};
const DICTS: Partial<Record<Lang, Dict>> = { fr };

/**
 * Current language. Set from the URL (/fr, /ar, /en) by the language guard.
 * Templates read texts with `t().section.key`.
 */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly doc = inject(DOCUMENT);
  private readonly router = inject(Router);
  /** Number of the latest use() call: when languages are switched quickly, the last one wins */
  private seq = 0;

  readonly langs = LANGS;
  readonly lang = signal<Lang>(DEFAULT_LANG);
  readonly t = computed(() => DICTS[this.lang()] ?? fr);
  readonly dir = computed(() => this.t().meta.dir as 'ltr' | 'rtl');
  /** Locale for dates and numbers */
  readonly locale = computed(() => ({ fr: 'fr-TN', en: 'en-GB', ar: 'ar-TN' })[this.lang()]);

  /** Switches to a language (downloading its texts first if needed). Resolves to false for an unknown language. */
  async use(lang: string): Promise<boolean> {
    if (!isLang(lang)) return false;
    const seq = ++this.seq;
    DICTS[lang] ??= await LOADERS[lang]();
    if (seq !== this.seq) return true; // a newer call has taken over
    this.lang.set(lang);
    const root = this.doc.documentElement;
    root.lang = lang;
    root.dir = DICTS[lang]!.meta.dir;
    return true;
  }

  /** Absolute app path in the current language, e.g. link('services') -> /fr/services */
  link(path = ''): string {
    return `/${this.lang()}${path ? '/' + path : ''}`;
  }

  /** Same page in another language */
  switchTo(lang: Lang): void {
    const tree = this.router.parseUrl(this.router.url);
    const segments = tree.root.children['primary']?.segments.map((s) => s.path) ?? [];
    if (segments.length && isLang(segments[0])) segments[0] = lang;
    else segments.unshift(lang);
    this.router.navigate(['/', ...segments], { queryParams: tree.queryParams, fragment: tree.fragment ?? undefined });
  }
}
