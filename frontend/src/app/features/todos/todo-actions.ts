import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { errorMessage, fieldErrors } from '../../core/api/api-error';
import { ConfirmService } from '../../core/confirm/confirm.service';
import { SubtaskService } from './subtask.service';
import { SubtaskToggle } from './todo-item/todo-item.component';
import { SubtaskResponse, TodoRequest, TodoResponse } from './todo.models';
import { TodoService } from './todo.service';

/** null = form closed; otherwise open to create a task (optionally in a list) or edit one. */
export type TodoFormState =
  | { mode: 'create'; listId: number | null }
  | { mode: 'edit'; todo: TodoResponse }
  | null;

/**
 * Task actions shared by every page that shows task rows (Home, a single list):
 * complete, delete, sub-task changes and the add/edit form.
 *
 * Provide it per page (`providers: [TodoActions]`) and register a change handler that
 * reloads the page's data after each change.
 */
@Injectable()
export class TodoActions {
  private readonly todoService = inject(TodoService);
  private readonly subtaskService = inject(SubtaskService);
  private readonly confirm = inject(ConfirmService);
  private changeHandler: () => void = () => undefined;

  /** Ids of tasks with a request in flight. */
  readonly busyIds = signal<ReadonlySet<number>>(new Set());
  /** Error from the last failed action (complete, delete, sub-task change). */
  readonly actionError = signal<string | null>(null);

  readonly formState = signal<TodoFormState>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly formFieldErrors = signal<Record<string, string>>({});

  /** Called after every change (successful or not) so the page can reload its data. */
  onChange(handler: () => void): void {
    this.changeHandler = handler;
  }

  isBusy(id: number): boolean {
    return this.busyIds().has(id);
  }

  setCompleted(todo: TodoResponse, completed: boolean): void {
    this.run(todo.id, this.todoService.setCompleted(todo.id, completed));
  }

  async deleteTodo(todo: TodoResponse): Promise<void> {
    const subtasks = todo.subtasks.length;
    const confirmed = await this.confirm.ask({
      title: 'Delete task?',
      message:
        subtasks > 0
          ? `"${todo.title}" and its ${subtasks} sub-task${subtasks === 1 ? '' : 's'} will be deleted.`
          : `"${todo.title}" will be deleted.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (confirmed) {
      this.run(todo.id, this.todoService.delete(todo.id));
    }
  }

  toggleSubtask(todo: TodoResponse, { subtask, completed }: SubtaskToggle): void {
    this.run(todo.id, this.subtaskService.update(todo.id, subtask.id, { title: subtask.title, completed }));
  }

  addSubtask(todo: TodoResponse, title: string): void {
    this.run(todo.id, this.subtaskService.add(todo.id, { title }));
  }

  deleteSubtask(todo: TodoResponse, subtask: SubtaskResponse): void {
    this.run(todo.id, this.subtaskService.delete(todo.id, subtask.id));
  }

  openCreate(listId: number | null = null): void {
    this.openForm({ mode: 'create', listId });
  }

  openEdit(todo: TodoResponse): void {
    this.openForm({ mode: 'edit', todo });
  }

  closeForm(): void {
    this.formState.set(null);
  }

  saveForm(request: TodoRequest): void {
    const state = this.formState();
    if (!state) {
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.formFieldErrors.set({});
    const save$ =
      state.mode === 'create' ? this.todoService.create(request) : this.todoService.update(state.todo.id, request);
    save$.subscribe({
      next: () => {
        this.saving.set(false);
        this.formState.set(null);
        this.changeHandler();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.formError.set(errorMessage(error));
        this.formFieldErrors.set(fieldErrors(error));
      },
    });
  }

  private openForm(state: NonNullable<TodoFormState>): void {
    this.formError.set(null);
    this.formFieldErrors.set({});
    this.formState.set(state);
  }

  /** Runs a request for one task, marks it busy meanwhile, and notifies the page afterwards. */
  private run(id: number, request$: Observable<unknown>): void {
    this.actionError.set(null);
    this.busyIds.update((ids) => new Set(ids).add(id));
    const done = () =>
      this.busyIds.update((ids) => {
        const next = new Set(ids);
        next.delete(id);
        return next;
      });
    request$.subscribe({
      next: () => {
        done();
        this.changeHandler();
      },
      error: (error: unknown) => {
        done();
        this.actionError.set(errorMessage(error));
        this.changeHandler();
      },
    });
  }
}
