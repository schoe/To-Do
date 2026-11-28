import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

/** Remembers the choice in this browser. index.html reads the same key to avoid a light flash on load. */
export const THEME_KEY = 'mytodo.theme';

/** Browser toolbar color (meta theme-color) per theme; matches --color-bg in styles.css. */
const THEME_COLOR: Record<Theme, string> = { light: '#ffffff', dark: '#1a1a2e' };

/**
 * Light or dark theme. Light is the default (the OS setting is not used). The dark colors are the
 * `:root[data-theme='dark']` tokens in styles.css; this service only sets that attribute.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  readonly theme = signal<Theme>(this.readSaved());

  constructor() {
    effect(() => this.apply(this.theme()));
  }

  toggle(): void {
    this.theme.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
  }

  private apply(theme: Theme): void {
    const root = this.document.documentElement;
    if (theme === 'dark') {
      root.dataset['theme'] = 'dark';
    } else {
      delete root.dataset['theme'];
    }
    this.document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute(
      'content',
      THEME_COLOR[theme],
    );
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Storage blocked: the theme still applies, it just isn't remembered.
    }
  }

  private readSaved(): Theme {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }
}
