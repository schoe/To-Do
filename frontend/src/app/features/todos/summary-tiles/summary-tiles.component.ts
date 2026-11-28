import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, output, signal } from '@angular/core';

import { SummaryResponse, TodoFilter } from '../todo.models';

/** How long a tile's border pulses after its count goes up: 0.5s to grow, 0.5s to shrink back. */
export const PULSE_MS = 1000;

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

  /** Tiles whose count just went up; their border pulses for PULSE_MS. */
  protected readonly pulsing = signal<ReadonlySet<TodoFilter>>(new Set());
  private previous: SummaryResponse | undefined;
  private readonly timers = new Map<TodoFilter, ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((timer) => clearTimeout(timer)));

    // Compare each new summary with the last one; a count that went up (e.g. a new task due today) pulses
    // its tile. Nothing pulses on the first load, and counts that go down don't pulse.
    effect(() => {
      const summary = this.summary();
      if (!summary) {
        return; // loading or failed: keep the last counts to compare against
      }
      const previous = this.previous;
      this.previous = summary;
      if (previous) {
        this.tiles
          .map((tile) => tile.filter)
          .filter((filter) => summary[filter] > previous[filter])
          .forEach((filter) => this.pulse(filter));
      }
    });
  }

  private pulse(filter: TodoFilter): void {
    clearTimeout(this.timers.get(filter));
    this.pulsing.update((set) => new Set(set).add(filter));
    this.timers.set(
      filter,
      setTimeout(() => {
        this.pulsing.update((set) => {
          const next = new Set(set);
          next.delete(filter);
          return next;
        });
      }, PULSE_MS),
    );
  }

  protected count(filter: TodoFilter): string {
    const summary = this.summary();
    const count = summary?.[filter];
    return typeof count === 'number' ? String(count) : '–';
  }
}
