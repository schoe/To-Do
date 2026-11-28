import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';

import { errorMessage } from '../../../core/api/api-error';
import { DataSync } from '../../../core/data/data-sync.service';
import { LayoutService } from '../../../core/layout/layout.service';
import { GreetingButtonComponent } from '../../../core/profile/greeting-button/greeting-button.component';
import { ProfileService } from '../../../core/profile/profile.service';
import { ThemeToggleComponent } from '../../../core/theme/theme-toggle/theme-toggle.component';
import { TodoListService } from '../../lists/todo-list.service';
import { SummaryTilesComponent } from '../summary-tiles/summary-tiles.component';
import { TodoActions } from '../todo-actions';
import { TodoFormDialogComponent } from '../todo-form-dialog/todo-form-dialog.component';
import { TodoItemComponent } from '../todo-item/todo-item.component';
import { TodoFilter, parseTodoFilter } from '../todo.models';
import { TodoService } from '../todo.service';

const HEADINGS: Record<TodoFilter, string> = {
  today: "Today's Task",
  scheduled: 'Scheduled',
  all: 'All Tasks',
  overdue: 'Overdue',
  completed: 'Completed',
};

const EMPTY_MESSAGES: Record<TodoFilter, string> = {
  today: 'Nothing due today. Enjoy!',
  scheduled: 'Nothing scheduled yet.',
  all: 'No open tasks. Add one with the + button.',
  overdue: 'Nothing overdue. Nice work!',
  completed: 'Nothing completed yet. Tick off a task and it shows up here.',
};

/**
 * Home screen: greeting, summary tiles and the filtered task list (SPEC 7.1).
 * The selected tile is kept in the URL (`/?filter=overdue`). On desktop the greeting and
 * tiles live in the sidebar instead.
 */
@Component({
  selector: 'app-home-page',
  imports: [RouterLink, SummaryTilesComponent, TodoItemComponent, TodoFormDialogComponent, GreetingButtonComponent, ThemeToggleComponent],
  providers: [TodoActions],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePageComponent {
  private readonly todoService = inject(TodoService);
  private readonly listService = inject(TodoListService);
  private readonly router = inject(Router);
  private readonly dataSync = inject(DataSync);
  protected readonly layout = inject(LayoutService);
  protected readonly actions = inject(TodoActions);

  /** `?filter=` query parameter (bound via withComponentInputBinding). */
  readonly filter = input<string | undefined>();
  /** The selected tile: follows the URL, and changes immediately when a tile is clicked. */
  protected readonly selectedFilter = linkedSignal(() => parseTodoFilter(this.filter()));

  protected readonly profile = inject(ProfileService);
  /** Re-read every minute so "overdue" highlighting stays current. */
  protected readonly now = signal(new Date());

  /** Only needed for the mobile/tablet header and tiles; the sidebar shows them on desktop. */
  protected readonly summary = rxResource({
    params: () => (this.layout.isDesktop() ? undefined : {}),
    stream: () => this.todoService.getSummary(),
  });
  protected readonly todos = rxResource({
    params: () => ({ filter: this.selectedFilter() }),
    stream: ({ params }) => this.todoService.getTodos(params),
  });
  protected readonly lists = rxResource({ stream: () => this.listService.getLists() });

  protected readonly loadError = computed(() => (this.todos.error() ? errorMessage(this.todos.error()) : ''));
  protected readonly heading = computed(() => HEADINGS[this.selectedFilter()]);
  protected readonly emptyMessage = computed(() => EMPTY_MESSAGES[this.selectedFilter()]);
  protected readonly subtitle = computed(() => {
    if (!this.summary.hasValue()) {
      return '';
    }
    const { today, overdue } = this.summary.value();
    return today + overdue > 0 ? 'You have work today' : 'Nothing due today';
  });

  constructor() {
    this.actions.onChange(() => this.refresh());
    this.dataSync.onChange(() => {
      this.now.set(new Date());
      this.summary.reload();
      this.todos.reload();
      this.lists.reload();
    });
    const timer = setInterval(() => this.now.set(new Date()), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected selectFilter(filter: TodoFilter): void {
    this.selectedFilter.set(filter);
    void this.router.navigate(['/'], {
      queryParams: { filter: filter === 'today' ? null : filter },
      replaceUrl: true,
    });
  }

  /** Reloads this page and anything else on screen (the sidebar's counts). */
  protected refresh(): void {
    this.dataSync.changed();
  }
}
