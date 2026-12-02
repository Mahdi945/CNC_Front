import { DOCUMENT, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type Theme = 'light' | 'dark';

/** Light / dark mode. The initial value is set before Angular starts by a small script in index.html. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly theme = signal<Theme>(
    this.browser && this.doc.documentElement.dataset['theme'] === 'light' ? 'light' : 'dark',
  );

  toggle(): void {
    this.set(this.theme() === 'dark' ? 'light' : 'dark');
  }

  set(theme: Theme): void {
    this.theme.set(theme);
    const root = this.doc.documentElement;
    root.classList.add('theme-switching');
    root.dataset['theme'] = theme;
    this.doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#070d18' : '#f4f6fa');
    if (this.browser) {
      try {
        localStorage.setItem('theme', theme);
      } catch {
        /* private mode */
      }
      setTimeout(() => root.classList.remove('theme-switching'), 400);
    }
  }
}
