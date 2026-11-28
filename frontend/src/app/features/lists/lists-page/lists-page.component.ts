import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { errorMessage, fieldErrors } from '../../../core/api/api-error';
import { DataSync } from '../../../core/data/data-sync.service';
import { LayoutService } from '../../../core/layout/layout.service';
import { ThemeToggleComponent } from '../../../core/theme/theme-toggle/theme-toggle.component';
import { ListCardComponent } from '../list-card/list-card.component';
import { ListFormDialogComponent } from '../list-form-dialog/list-form-dialog.component';
import { TodoListRequest } from '../todo-list.models';
import { TodoListService } from '../todo-list.service';

/** "All Task List": one colored card per list, plus creating a new list (SPEC 7.2). */
@Component({
  selector: 'app-lists-page',
  imports: [RouterLink, ListCardComponent, ListFormDialogComponent, ThemeToggleComponent],
  templateUrl: './lists-page.component.html',
  styleUrl: './lists-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListsPageComponent {
  private readonly listService = inject(TodoListService);
  private readonly dataSync = inject(DataSync);
  protected readonly layout = inject(LayoutService);

  protected readonly lists = rxResource({ stream: () => this.listService.getLists() });
  protected readonly loadError = computed(() => (this.lists.error() ? errorMessage(this.lists.error()) : ''));

  protected readonly formOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly formFieldErrors = signal<Record<string, string>>({});

  constructor() {
    this.dataSync.onChange(() => this.lists.reload());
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
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.dataSync.changed();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.formError.set(errorMessage(error));
        this.formFieldErrors.set(fieldErrors(error));
      },
    });
  }
}
