import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { TodoListRequest, TodoListResponse } from './todo-list.models';

@Injectable({ providedIn: 'root' })
export class TodoListService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/lists`;

  getLists(): Observable<TodoListResponse[]> {
    return this.http.get<TodoListResponse[]>(this.baseUrl);
  }

  create(request: TodoListRequest): Observable<TodoListResponse> {
    return this.http.post<TodoListResponse>(this.baseUrl, request);
  }

  update(id: number, request: TodoListRequest): Observable<TodoListResponse> {
    return this.http.put<TodoListResponse>(`${this.baseUrl}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
