import { Injectable, Signal, signal } from '@angular/core';

/** Desktop breakpoint from SPEC 7.5 (desktop > 1024px). Keep in sync with the CSS media queries. */
export const DESKTOP_QUERY = '(min-width: 1025px)';

/** Tracks the current layout so components can render different structures (not just styles). */
@Injectable({ providedIn: 'root' })
export class LayoutService {
  readonly isDesktop: Signal<boolean>;

  constructor() {
    const media =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia(DESKTOP_QUERY)
        : null;
    const isDesktop = signal(media?.matches ?? false);
    media?.addEventListener('change', (event) => isDesktop.set(event.matches));
    this.isDesktop = isDesktop.asReadonly();
  }
}
