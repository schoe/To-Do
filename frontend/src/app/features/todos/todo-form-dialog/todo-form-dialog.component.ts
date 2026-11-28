import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

import { ModalDialogDirective } from '../../../shared/directives/modal-dialog.directive';
import { OpenPickerOnClickDirective } from '../../../shared/directives/open-picker-on-click.directive';
import { TimeWheelComponent } from '../../../shared/time-wheel/time-wheel.component';
import { notBlank } from '../../../shared/validators/not-blank.validator';
import { TodoListResponse } from '../../lists/todo-list.models';
import { defaultDue, toInputTime, toIsoDate } from '../todo-dates';
import { TodoRequest, TodoResponse } from '../todo.models';

/** Same rule as the backend: a due time needs a due date. */
export function dueTimeRequiresDueDate(group: AbstractControl): ValidationErrors | null {
  const dueDate = group.get('dueDate')?.value as string;
  const dueTime = group.get('dueTime')?.value as string;
  return dueTime && !dueDate ? { dueTimeWithoutDate: true } : null;
}

/**
 * Add / Edit task form in a modal dialog (bottom sheet on mobile).
 * Dumb component: it emits the request; the page saves it and passes back server errors.
 */
@Component({
  selector: 'app-todo-form-dialog',
  imports: [ReactiveFormsModule, ModalDialogDirective, OpenPickerOnClickDirective, TimeWheelComponent],
  templateUrl: './todo-form-dialog.component.html',
  styleUrl: './todo-form-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoFormDialogComponent implements OnInit {
  /** The task to edit, or null to create a new one. */
  readonly todo = input<TodoResponse | null>(null);
  readonly lists = input<TodoListResponse[]>([]);
  /** Pre-selected list when creating (e.g. from a list's page). */
  readonly defaultListId = input<number | null>(null);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  /** Field errors from a 400 response, keyed by field name. */
  readonly serverFieldErrors = input<Record<string, string>>({});

  readonly save = output<TodoRequest>();
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly injector = inject(Injector);

  protected readonly form = new FormGroup(
    {
      title: new FormControl('', { nonNullable: true, validators: [notBlank, Validators.maxLength(200)] }),
      description: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(2000)] }),
      dueDate: new FormControl('', { nonNullable: true }),
      dueTime: new FormControl('', { nonNullable: true }),
      listId: new FormControl<number | null>(null),
      subtasks: new FormArray<FormControl<string>>([]),
    },
    { validators: dueTimeRequiresDueDate },
  );

  ngOnInit(): void {
    const todo = this.todo();
    if (todo) {
      this.form.patchValue({
        title: todo.title,
        description: todo.description ?? '',
        dueDate: todo.dueDate ?? '',
        dueTime: toInputTime(todo.dueTime),
        listId: todo.listId,
      });
    } else {
      // A new task is due today, 5 minutes from now; both can be changed or cleared.
      this.form.patchValue({ ...defaultDue(new Date()), listId: this.defaultListId() });
    }
  }

  /** The iOS-style time wheel under the date/time row. */
  protected readonly timeWheelOpen = signal(false);

  protected openTimeWheel(): void {
    const dueTime = this.form.controls.dueTime;
    if (!dueTime.value) {
      // Start the wheel somewhere useful instead of midnight.
      this.setDueTime(defaultDue(new Date()).dueTime);
    }
    this.timeWheelOpen.set(true);
  }

  protected toggleTimeWheel(): void {
    if (this.timeWheelOpen()) {
      this.timeWheelOpen.set(false);
    } else {
      this.openTimeWheel();
    }
  }

  /** Escape in the time field closes only the wheel, not the whole dialog. */
  protected closeTimeWheel(event: Event): void {
    if (this.timeWheelOpen()) {
      event.preventDefault();
      event.stopPropagation();
      this.timeWheelOpen.set(false);
    }
  }

  /**
   * After Done, Enter or Escape the focused wheel disappears, so put focus back on the time field.
   * A click outside already moved focus somewhere else, so leave it there.
   */
  protected onTimeWheelClosed(): void {
    this.timeWheelOpen.set(false);
    afterNextRender(
      () => {
        const active = document.activeElement;
        if (!active || active === document.body || !active.isConnected) {
          this.dialog().nativeElement.querySelector<HTMLInputElement>('#todo-due-time')?.focus();
        }
      },
      { injector: this.injector },
    );
  }

  /** A time from the wheel. A time needs a date, so an empty date becomes today. */
  protected setDueTime(time: string): void {
    const { dueDate, dueTime } = this.form.controls;
    dueTime.setValue(time);
    dueTime.markAsDirty();
    if (!dueDate.value) {
      dueDate.setValue(toIsoDate(new Date()));
    }
  }

  protected get isEdit(): boolean {
    return this.todo() !== null;
  }

  protected get subtasks(): FormArray<FormControl<string>> {
    return this.form.controls.subtasks;
  }

  protected addSubtask(): void {
    this.subtasks.push(
      new FormControl('', { nonNullable: true, validators: [notBlank, Validators.maxLength(200)] }),
    );
    const id = `subtask-${this.subtasks.length - 1}`;
    afterNextRender(() => this.dialog().nativeElement.querySelector<HTMLInputElement>(`#${id}`)?.focus(), {
      injector: this.injector,
    });
  }

  protected removeSubtask(index: number): void {
    this.subtasks.removeAt(index);
  }

  /** Error message for a field: client-side validation first, then the server's. */
  protected errorFor(field: 'title' | 'description' | 'dueTime'): string | null {
    const control = this.form.controls[field];
    if (control.touched || control.dirty) {
      if (control.hasError('required')) {
        return 'Title is required.';
      }
      if (control.hasError('maxlength')) {
        return `Must be at most ${control.getError('maxlength').requiredLength} characters.`;
      }
      if (field === 'dueTime' && this.form.hasError('dueTimeWithoutDate')) {
        return 'Set a due date to use a due time.';
      }
    }
    return this.serverFieldErrors()[field] ?? null;
  }

  protected subtaskError(index: number): string | null {
    const control = this.subtasks.at(index);
    if (control.touched && control.invalid) {
      return 'Sub-task title is required (max 200 characters).';
    }
    return this.serverFieldErrors()[`subtasks[${index}].title`] ?? null;
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      return;
    }
    const value = this.form.getRawValue();
    const request: TodoRequest = {
      title: value.title.trim(),
      description: value.description.trim() || null,
      dueDate: value.dueDate || null,
      dueTime: value.dueDate && value.dueTime ? value.dueTime : null,
      listId: value.listId,
    };
    if (!this.isEdit) {
      request.subtasks = value.subtasks.map((title) => ({ title: title.trim() }));
    }
    this.save.emit(request);
  }
}
