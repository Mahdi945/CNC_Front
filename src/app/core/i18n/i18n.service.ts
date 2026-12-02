import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DEFAULT_LANG, Lang, LANGS, isLang } from '../site';
import { fr, type Dict } from './fr';
import { en } from './en';
import { ar } from './ar';

const DICTS: Record<Lang, Dict> = { fr, en, ar };

/**
 * Current language. Set from the URL (/fr, /ar, /en) by the language guard.
 * Templates read texts with `t().section.key`.
 */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly doc = inject(DOCUMENT);
  private readonly router = inject(Router);

  readonly langs = LANGS;
  readonly lang = signal<Lang>(DEFAULT_LANG);
  readonly t = computed(() => DICTS[this.lang()]);
  readonly dir = computed(() => this.t().meta.dir as 'ltr' | 'rtl');
  /** Locale for dates and numbers */
  readonly locale = computed(() => ({ fr: 'fr-TN', en: 'en-GB', ar: 'ar-TN' })[this.lang()]);

  dict(lang: Lang): Dict {
    return DICTS[lang];
  }

  use(lang: string): boolean {
    if (!isLang(lang)) return false;
    this.lang.set(lang);
    const root = this.doc.documentElement;
    root.lang = lang;
    root.dir = DICTS[lang].meta.dir;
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
