import { AfterViewInit, Directive, ElementRef, OnDestroy, inject, output } from '@angular/core';

/**
 * Turns a native `<dialog>` into a modal that lives exactly as long as its component:
 * - opens with showModal() as soon as it exists (focus moves to the `autofocus` element),
 * - emits `dismissed` on Escape, a backdrop click, or a close by the browser,
 * - closes on destroy, so the browser returns focus to the element that opened it.
 *
 * Usage: `<dialog appModalDialog (dismissed)="close()">`. The parent removes the component
 * to close it.
 */
@Directive({
  selector: 'dialog[appModalDialog]',
  host: {
    '(cancel)': 'onCancel($event)',
    '(close)': 'onClose()',
    '(click)': 'onClick($event)',
  },
})
export class ModalDialogDirective implements AfterViewInit, OnDestroy {
  private readonly dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  private destroyed = false;
  /** The element that had focus before the dialog opened; it gets focus back on close. */
  private opener: HTMLElement | null = null;

  readonly dismissed = output<void>();

  ngAfterViewInit(): void {
    this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // showModal is missing in some test DOMs
    if (typeof this.dialog.showModal === 'function' && !this.dialog.open) {
      this.dialog.showModal();
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.dialog.open && typeof this.dialog.close === 'function') {
      this.dialog.close();
    }
    // Angular removes the dialog from the page before this runs, so the browser can't restore
    // focus itself. Do it here, if the opener is still on the page.
    if (this.opener?.isConnected) {
      this.opener.focus();
    }
  }

  /** Escape key: let the parent decide (it removes the component). */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.dismissed.emit();
  }

  /** Closed by the browser rather than by us: keep the parent's state in sync. */
  protected onClose(): void {
    if (!this.destroyed) {
      this.dismissed.emit();
    }
  }

  /** A click on the dialog element itself is a click on the backdrop. */
  protected onClick(event: MouseEvent): void {
    if (event.target === this.dialog) {
      this.dismissed.emit();
    }
  }
}
