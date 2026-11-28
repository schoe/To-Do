import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';

import { errorMessage, fieldErrors } from '../../api/api-error';
import { DataSync } from '../../data/data-sync.service';
import { GreetingButtonComponent } from '../../profile/greeting-button/greeting-button.component';
import { ProfileService } from '../../profile/profile.service';
import { ListFormDialogComponent } from '../../../features/lists/list-form-dialog/list-form-dialog.component';
import { listColor } from '../../../features/lists/list-colors';
import { TodoListRequest } from '../../../features/lists/todo-list.models';
import { TodoListService } from '../../../features/lists/todo-list.service';
import { SummaryTilesComponent } from '../../../features/todos/summary-tiles/summary-tiles.component';
import { TodoFilter, parseTodoFilter } from '../../../features/todos/todo.models';
import { TodoService } from '../../../features/todos/todo.service';

/**
 * Desktop sidebar (SPEC 7.5): greeting, summary tiles and the lists. Always visible on desktop,
 * so the pages don't need back arrows there.
 */
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, SummaryTilesComponent, ListFormDialogComponent, GreetingButtonComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  private readonly todoService = inject(TodoService);
  private readonly listService = inject(TodoListService);
  private readonly router = inject(Router);
  private readonly dataSync = inject(DataSync);

  protected readonly profile = inject(ProfileService);
  protected readonly listColor = listColor;

  protected readonly summary = rxResource({ stream: () => this.todoService.getSummary() });
  protected readonly lists = rxResource({ stream: () => this.listService.getLists() });

  protected readonly subtitle = computed(() => {
    if (!this.summary.hasValue()) {
      return '';
    }
    const { today, overdue } = this.summary.value();
    return today + overdue > 0 ? 'You have work today' : 'Nothing due today';
  });

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** The tile to highlight: the Home filter while on Home, otherwise none. */
  protected readonly selectedFilter = computed<TodoFilter | null>(() => {
    const tree = this.router.parseUrl(this.url());
    const onHome = !tree.root.children['primary'];
    return onHome ? parseTodoFilter(tree.queryParams['filter']) : null;
  });

  protected readonly formOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly formFieldErrors = signal<Record<string, string>>({});

  constructor() {
    this.dataSync.onChange(() => {
      this.summary.reload();
      this.lists.reload();
    });
  }

  protected goToFilter(filter: TodoFilter): void {
    void this.router.navigate(['/'], { queryParams: { filter: filter === 'today' ? null : filter } });
  }

  protected openCreate(): void {
    this.formError.set(null);
    this.formFieldErrors.set({});
    this.formOpen.set(true);
  }

  protected create(request: TodoListRequest): void {
    this.saving.set(true);
    this.formError.set(null);
    this.formFieldErrors.set({});
    this.listService.create(request).subscribe({
      next: (list) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.dataSync.changed();
        void this.router.navigate(['/lists', list.id]);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.formError.set(errorMessage(error));
        this.formFieldErrors.set(fieldErrors(error));
      },
    });
  }
}
