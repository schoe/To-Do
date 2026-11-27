import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { SummaryResponse, TodoFilter } from '../todo.models';

interface Tile {
  filter: TodoFilter;
  label: string;
}

/** The summary tiles (Completed spans the full width below). Clicking a tile selects it as the task filter. */
@Component({
  selector: 'app-summary-tiles',
  templateUrl: './summary-tiles.component.html',
  styleUrl: './summary-tiles.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SummaryTilesComponent {
  /** Undefined while loading or on error; counts then show as "–". */
  readonly summary = input<SummaryResponse | undefined>();
  /** The highlighted tile, or null for none (e.g. in the sidebar while a list is open). */
  readonly selected = input<TodoFilter | null>(null);
  readonly selectedChange = output<TodoFilter>();

  protected readonly tiles: readonly Tile[] = [
    { filter: 'today', label: 'Today' },
    { filter: 'scheduled', label: 'Scheduled' },
    { filter: 'all', label: 'All' },
    { filter: 'overdue', label: 'Overdue' },
    { filter: 'completed', label: 'Completed' },
  ];

  protected count(filter: TodoFilter): string {
    const summary = this.summary();
    const count = summary?.[filter];
    return typeof count === 'number' ? String(count) : '–';
  }
}
