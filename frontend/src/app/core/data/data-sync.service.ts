import { Injectable, effect, signal, untracked } from '@angular/core';

/**
 * Lets independent parts of the screen (sidebar, current page) stay in step: whoever changes
 * tasks or lists calls `changed()`, and everyone who registered with `onChange()` reloads.
 */
@Injectable({ providedIn: 'root' })
export class DataSync {
  private readonly version = signal(0);

  /** Call after any successful (or failed) change to tasks or lists. */
  changed(): void {
    this.version.update((v) => v + 1);
  }

  /**
   * Runs `reload` after every future `changed()` call (not immediately).
   * Must be called in an injection context, e.g. a component constructor.
   */
  onChange(reload: () => void): void {
    const start = this.version();
    effect(() => {
      if (this.version() !== start) {
        untracked(reload);
      }
    });
  }
}
