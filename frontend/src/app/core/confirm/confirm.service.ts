import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  /** Label of the confirming button, e.g. "Delete". */
  confirmLabel: string;
  /** Styles the confirm button as destructive. */
  danger?: boolean;
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (confirmed: boolean) => void;
}

/**
 * App-wide styled replacement for window.confirm(). The app shell renders the dialog;
 * callers just `await confirm.ask(...)`.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly pendingState = signal<PendingConfirm | null>(null);
  readonly pending = this.pendingState.asReadonly();

  ask(options: ConfirmOptions): Promise<boolean> {
    this.pendingState()?.resolve(false); // only one at a time
    return new Promise<boolean>((resolve) => this.pendingState.set({ ...options, resolve }));
  }

  /** Called by the dialog. */
  answer(confirmed: boolean): void {
    const pending = this.pendingState();
    this.pendingState.set(null);
    pending?.resolve(confirmed);
  }
}
