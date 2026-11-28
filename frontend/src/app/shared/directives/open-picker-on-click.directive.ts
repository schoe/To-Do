import { Directive, ElementRef, inject } from '@angular/core';

/**
 * Opens the browser's own date/time picker when the field is clicked anywhere, not only on its
 * calendar or clock icon. Typing in the field still works, and so does the keyboard.
 *
 * Usage: `<input type="date" appOpenPickerOnClick />`
 */
@Directive({
  selector: 'input[appOpenPickerOnClick]',
  host: { '(click)': 'open()' },
})
export class OpenPickerOnClickDirective {
  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  protected open(): void {
    if (this.input.disabled || this.input.readOnly || typeof this.input.showPicker !== 'function') {
      return;
    }
    try {
      this.input.showPicker();
    } catch {
      // Some browsers refuse (e.g. no picker for this type, or the picker is already open): the field
      // still works by typing or with its own icon.
    }
  }
}
