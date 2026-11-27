import { ChangeDetectionStrategy, Component, OnInit, computed, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { ModalDialogDirective } from '../../../shared/directives/modal-dialog.directive';
import { notBlank } from '../../../shared/validators/not-blank.validator';
import { LIST_PALETTE, listColor } from '../list-colors';
import { TodoListRequest, TodoListResponse } from '../todo-list.models';

/** Same rule as the backend: "#RGB", "#RRGGBB" or a lower-case palette token. */
export const COLOR_PATTERN = /^(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3}|[a-z][a-z0-9-]{0,29})$/;

/** Create / rename / recolor a list. Dumb: emits the request; the page saves it. */
@Component({
  selector: 'app-list-form-dialog',
  imports: [ReactiveFormsModule, ModalDialogDirective],
  templateUrl: './list-form-dialog.component.html',
  styleUrl: './list-form-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListFormDialogComponent implements OnInit {
  /** The list to edit, or null to create one. */
  readonly list = input<TodoListResponse | null>(null);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly serverFieldErrors = input<Record<string, string>>({});

  readonly save = output<TodoListRequest>();
  readonly closed = output<void>();

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [notBlank, Validators.maxLength(50)] }),
    color: new FormControl(LIST_PALETTE[0].value, {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(COLOR_PATTERN)],
    }),
  });

  /** The palette, plus the list's current color if it isn't one of them. */
  protected readonly swatches = computed(() => {
    const current = this.list()?.color;
    const inPalette = !current || LIST_PALETTE.some((c) => c.value.toLowerCase() === current.toLowerCase());
    return inPalette ? LIST_PALETTE : [...LIST_PALETTE, { value: current, label: 'Current color' }];
  });

  protected readonly listColor = listColor;

  ngOnInit(): void {
    const list = this.list();
    if (list) {
      const match = LIST_PALETTE.find((c) => c.value.toLowerCase() === list.color.toLowerCase());
      this.form.setValue({ name: list.name, color: match?.value ?? list.color });
    }
  }

  protected get isEdit(): boolean {
    return this.list() !== null;
  }

  protected nameError(): string | null {
    const control = this.form.controls.name;
    if (control.touched || control.dirty) {
      if (control.hasError('required')) {
        return 'Name is required.';
      }
      if (control.hasError('maxlength')) {
        return 'Must be at most 50 characters.';
      }
    }
    return this.serverFieldErrors()['name'] ?? null;
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      return;
    }
    const { name, color } = this.form.getRawValue();
    this.save.emit({ name: name.trim(), color });
  }
}
