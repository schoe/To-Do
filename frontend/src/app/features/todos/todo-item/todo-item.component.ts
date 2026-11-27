import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { notBlank } from '../../../shared/validators/not-blank.validator';
import { completedLabel, dueDateLabel, formatTime, isOverdue } from '../todo-dates';
import { SubtaskResponse, TodoResponse } from '../todo.models';

export interface SubtaskToggle {
  subtask: SubtaskResponse;
  completed: boolean;
}

/** One task row: checkbox, due date/time, title, "..." menu and sub-tasks. */
@Component({
  selector: 'app-todo-item',
  imports: [ReactiveFormsModule],
  templateUrl: './todo-item.component.html',
  styleUrl: './todo-item.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class TodoItemComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  readonly todo = input.required<TodoResponse>();
  /** Current time, used for the date label and overdue highlight. */
  readonly now = input<Date>(new Date());
  /** Disables the controls while a request for this task is running. */
  readonly busy = input(false);

  readonly completedChange = output<boolean>();
  readonly editRequested = output<void>();
  readonly deleteRequested = output<void>();
  readonly subtaskToggle = output<SubtaskToggle>();
  readonly subtaskAdd = output<string>();
  readonly subtaskDelete = output<SubtaskResponse>();

  protected readonly menuOpen = signal(false);
  protected readonly addingSubtask = signal(false);
  protected readonly newSubtask = new FormControl('', {
    nonNullable: true,
    validators: [notBlank, Validators.maxLength(200)],
  });

  protected readonly overdue = computed(() => isOverdue(this.todo(), this.now()));
  protected readonly dateLabel = computed(() => {
    const dueDate = this.todo().dueDate;
    return dueDate ? dueDateLabel(dueDate, this.now()) : null;
  });
  /** When it was ticked off, e.g. "Today, 4:50 PM"; null for open tasks. */
  protected readonly doneLabel = computed(() => {
    const { completed, completedAt } = this.todo();
    return completed && completedAt ? completedLabel(completedAt, this.now()) : null;
  });
  protected readonly timeLabel = computed(() => {
    const dueTime = this.todo().dueTime;
    return dueTime ? formatTime(dueTime) : null;
  });

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  /** Escape closes an open menu and puts focus back on its button. */
  protected onEscape(): void {
    if (this.menuOpen()) {
      this.closeMenu();
      this.focusMenuButton();
    }
  }

  /** Closes the menu when focus leaves it (click elsewhere or Tab away). */
  protected onMenuFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    const menu = this.host.nativeElement.querySelector('.menu');
    if (!next || !menu?.contains(next)) {
      this.closeMenu();
    }
  }

  /** Focus moves back to the "..." button first, so the dialog that opens next returns focus there. */
  protected edit(): void {
    this.closeMenu();
    this.focusMenuButton();
    this.editRequested.emit();
  }

  protected remove(): void {
    this.closeMenu();
    this.focusMenuButton();
    this.deleteRequested.emit();
  }

  private focusMenuButton(): void {
    this.host.nativeElement.querySelector<HTMLButtonElement>('.menu__toggle')?.focus();
  }

  protected startAddSubtask(): void {
    this.addingSubtask.set(true);
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLInputElement>('.subtask-input')?.focus(), {
      injector: this.injector,
    });
  }

  protected submitSubtask(): void {
    if (this.newSubtask.invalid) {
      this.newSubtask.markAsTouched();
      return;
    }
    this.subtaskAdd.emit(this.newSubtask.value.trim());
    this.newSubtask.reset();
    this.addingSubtask.set(false);
  }

  protected cancelSubtask(): void {
    this.newSubtask.reset();
    this.addingSubtask.set(false);
  }
}
