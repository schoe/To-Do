import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Like Validators.required, but also rejects whitespace-only strings (matches backend @NotBlank). */
export function notBlank(control: AbstractControl<string | null>): ValidationErrors | null {
  const value = control.value;
  return typeof value === 'string' && value.trim().length > 0 ? null : { required: true };
}
