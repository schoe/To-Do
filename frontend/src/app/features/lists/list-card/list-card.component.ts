import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { listColor } from '../list-colors';
import { TodoListResponse } from '../todo-list.models';

/** One colored list card: name, task count, completed badge and arrow. Links to the list. */
@Component({
  selector: 'app-list-card',
  imports: [RouterLink],
  templateUrl: './list-card.component.html',
  styleUrl: './list-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListCardComponent {
  readonly list = input.required<TodoListResponse>();

  protected readonly background = computed(() => listColor(this.list().color));
  protected readonly taskLabel = computed(() => {
    const n = this.list().taskCount;
    return `${n} ${n === 1 ? 'task' : 'tasks'}`;
  });
}
