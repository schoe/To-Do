import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { of } from 'rxjs';

import { errorMessage, fieldErrors } from '../../../core/api/api-error';
import { ConfirmService } from '../../../core/confirm/confirm.service';
import { DataSync } from '../../../core/data/data-sync.service';
import { LayoutService } from '../../../core/layout/layout.service';
import { ThemeToggleComponent } from '../../../core/theme/theme-toggle/theme-toggle.component';
import { TodoActions } from '../../todos/todo-actions';
import { TodoFormDialogComponent } from '../../todos/todo-form-dialog/todo-form-dialog.component';
import { TodoItemComponent } from '../../todos/todo-item/todo-item.component';
import { TodoService } from '../../todos/todo.service';
import { ListFormDialogComponent } from '../list-form-dialog/list-form-dialog.component';
import { listColor } from '../list-colors';
import { TodoListRequest } from '../todo-list.models';
import { TodoListService } from '../todo-list.service';

/** Tasks in one list (route /lists/:id), open first, then completed. */
@Component({
  selector: 'app-list-detail-page',
  imports: [RouterLink, TodoItemComponent, TodoFormDialogComponent, ListFormDialogComponent, ThemeToggleComponent],
  providers: [TodoActions],
  templateUrl: './list-detail-page.component.html',
  styleUrl: './list-detail-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListDetailPageComponent {
  private readonly listService = inject(TodoListService);
  private readonly todoService = inject(TodoService);
  private readonly router = inject(Router);
  private readonly dataSync = inject(DataSync);
  private readonly confirm = inject(ConfirmService);
  private readonly title = inject(Title);
  protected readonly layout = inject(LayoutService);
  protected readonly actions = inject(TodoActions);

  /** Route parameter (bound via withComponentInputBinding). */
  readonly id = input.required<string>();
  protected readonly listId = computed(() => {
    const id = Number(this.id());
    return Number.isInteger(id) && id > 0 ? id : null;
  });

  protected readonly now = signal(new Date());

  /** All lists: needed for this list's details and for the task form's list dropdown. */
  protected readonly lists = rxResource({ stream: () => this.listService.getLists() });
  protected readonly list = computed(() => {
    const id = this.listId();
    return this.lists.hasValue() ? (this.lists.value().find((l) => l.id === id) ?? null) : null;
  });
  protected readonly notFound = computed(() => this.listId() === null || (this.lists.hasValue() && !this.list()));

  protected readonly todos = rxResource({
    params: () => ({ listId: this.listId() }),
    stream: ({ params }) =>
      params.listId === null ? of([]) : this.todoService.getTodos({ listId: params.listId }),
  });
  protected readonly openTodos = computed(() =>
    this.todos.hasValue() ? this.todos.value().filter((t) => !t.completed) : [],
  );
  protected readonly completedTodos = computed(() =>
    this.todos.hasValue() ? this.todos.value().filter((t) => t.completed) : [],
  );

  protected readonly loadError = computed(() => {
    const error = this.lists.error() ?? this.todos.error();
    return error ? errorMessage(error) : null;
  });
  protected readonly color = computed(() => listColor(this.list()?.color));

  protected readonly listFormOpen = signal(false);
  protected readonly listSaving = signal(false);
  protected readonly listFormError = signal<string | null>(null);
  protected readonly listFormFieldErrors = signal<Record<string, string>>({});
  protected readonly listActionError = signal<string | null>(null);

  constructor() {
    this.actions.onChange(() => this.refresh());
    // Browser tab and screen readers announce which list is open
    effect(() => {
      const list = this.list();
      if (list) {
        this.title.setTitle(`${list.name} · My To-Do`);
      }
    });
    this.dataSync.onChange(() => {
      this.now.set(new Date());
      this.lists.reload();
      this.todos.reload();
    });
  }

  /** Reloads this page and anything else on screen (the sidebar's counts). */
  protected refresh(): void {
    this.dataSync.changed();
  }

  protected openListForm(): void {
    this.listFormError.set(null);
    this.listFormFieldErrors.set({});
    this.listFormOpen.set(true);
  }

  protected saveList(request: TodoListRequest): void {
    const list = this.list();
    if (!list) {
      return;
    }
    this.listSaving.set(true);
    this.listFormError.set(null);
    this.listFormFieldErrors.set({});
    this.listService.update(list.id, request).subscribe({
      next: () => {
        this.listSaving.set(false);
        this.listFormOpen.set(false);
        this.dataSync.changed();
      },
      error: (error: unknown) => {
        this.listSaving.set(false);
        this.listFormError.set(errorMessage(error));
        this.listFormFieldErrors.set(fieldErrors(error));
      },
    });
  }

  protected async deleteList(): Promise<void> {
    const list = this.list();
    if (!list) {
      return;
    }
    const tasks = list.taskCount === 1 ? '1 task' : `${list.taskCount} tasks`;
    const confirmed = await this.confirm.ask({
      title: 'Delete list?',
      message:
        list.taskCount > 0
          ? `"${list.name}" will be deleted. Its ${tasks} will be kept without a list.`
          : `"${list.name}" will be deleted.`,
      confirmLabel: 'Delete list',
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    this.listActionError.set(null);
    this.listService.delete(list.id).subscribe({
      next: () => {
        this.dataSync.changed();
        void this.router.navigate(['/lists']);
      },
      error: (error: unknown) => this.listActionError.set(errorMessage(error)),
    });
  }
}
