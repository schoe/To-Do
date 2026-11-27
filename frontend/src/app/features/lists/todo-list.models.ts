/** Types mirror the backend DTOs. */

export interface TodoListRequest {
  name: string;
  /** Hex such as "#F8DDF7" or a palette token such as "pink". */
  color: string;
}

export interface TodoListResponse {
  id: number;
  name: string;
  color: string;
  taskCount: number;
  completedCount: number;
  createdAt: string;
  updatedAt: string;
}
