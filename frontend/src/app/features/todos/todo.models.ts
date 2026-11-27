/** Types mirror the backend DTOs. Dates are ISO strings: "2026-11-27"; times "14:30" or "14:30:00". */

/** `completed` lists completed tasks; the others list open tasks (see SPEC section 5). */
export const TODO_FILTERS = ['today', 'scheduled', 'all', 'overdue', 'completed'] as const;
export type TodoFilter = (typeof TODO_FILTERS)[number];

/** Parses a filter from the URL; anything unknown (or missing) means "today". */
export function parseTodoFilter(value: string | null | undefined): TodoFilter {
  return (TODO_FILTERS as readonly string[]).includes(value ?? '') ? (value as TodoFilter) : 'today';
}

export interface SubtaskRequest {
  title: string;
  /** Defaults to false on the server when omitted. */
  completed?: boolean;
}

export interface SubtaskResponse {
  id: number;
  title: string;
  completed: boolean;
}

export interface TodoRequest {
  title: string;
  description?: string | null;
  dueDate?: string | null;
  /** Only allowed when dueDate is set. */
  dueTime?: string | null;
  listId?: number | null;
  /** Only used on create; on update, use the sub-task endpoints. */
  subtasks?: SubtaskRequest[];
}

export interface TodoResponse {
  id: number;
  title: string;
  description: string | null;
  dueDate: string | null;
  dueTime: string | null;
  completed: boolean;
  completedAt: string | null;
  listId: number | null;
  listName: string | null;
  listColor: string | null;
  subtasks: SubtaskResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface SummaryResponse {
  today: number;
  scheduled: number;
  all: number;
  overdue: number;
  completed: number;
}

/** Query parameters for GET /api/todos. All optional; they combine with AND. */
export interface TodoQuery {
  filter?: TodoFilter;
  listId?: number;
  completed?: boolean;
}
