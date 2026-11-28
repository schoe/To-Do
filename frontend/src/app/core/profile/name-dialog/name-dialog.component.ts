import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { errorMessage, fieldErrors } from '../../api/api-error';
import { ModalDialogDirective } from '../../../shared/directives/modal-dialog.directive';
import { notBlank } from '../../../shared/validators/not-blank.validator';
import { PROFILE_NAME_MAX_LENGTH } from '../profile.models';
import { ProfileService } from '../profile.service';

/**
 * Asks for the user's name: once on the first visit, and again whenever the edit button next to the
 * greeting is clicked. Saving or dismissing it updates ProfileService, which removes this dialog.
 */
@Component({
  selector: 'app-name-dialog',
  imports: [ReactiveFormsModule, ModalDialogDirective],
  templateUrl: './name-dialog.component.html',
  styleUrl: './name-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NameDialogComponent {
  protected readonly profile = inject(ProfileService);

  protected readonly maxLength = PROFILE_NAME_MAX_LENGTH;
  /** Starts with the current name, so editing only needs a small change. */
  protected readonly name = new FormControl(this.profile.name() ?? '', {
    nonNullable: true,
    validators: [notBlank, Validators.maxLength(PROFILE_NAME_MAX_LENGTH)],
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);
  private readonly serverFieldError = signal<string | null>(null);

  protected readonly title = computed(() => {
    if (!this.profile.editing()) {
      return "Welcome! What's your name?";
    }
    return this.profile.name() ? 'Edit your name' : "What's your name?";
  });

  protected nameError(): string | null {
    if (this.name.touched || this.name.dirty) {
      if (this.name.hasError('required')) {
        return 'Please enter your name.';
      }
      if (this.name.hasError('maxlength')) {
        return `Must be at most ${PROFILE_NAME_MAX_LENGTH} characters.`;
      }
    }
    return this.serverFieldError();
  }

  protected dismiss(): void {
    this.profile.dismiss();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.name.markAsTouched();
    if (this.name.invalid || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.serverError.set(null);
    this.serverFieldError.set(null);
    // On success ProfileService closes the popup.
    this.profile.save({ name: this.name.value.trim() }).subscribe({
      error: (err: unknown) => {
        this.saving.set(false);
        const fieldError = fieldErrors(err)['name'];
        if (fieldError) {
          this.serverFieldError.set(fieldError);
        } else {
          this.serverError.set(errorMessage(err));
        }
      },
    });
  }
}
