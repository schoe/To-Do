import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { SummaryResponse, TodoQuery, TodoRequest, TodoResponse } from './todo.models';

@Injectable({ providedIn: 'root' })
export class TodoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/todos`;

  getTodos(query: TodoQuery = {}): Observable<TodoResponse[]> {
    let params = new HttpParams();
    if (query.filter) {
      params = params.set('filter', query.filter);
    }
    if (query.listId != null) {
      params = params.set('listId', query.listId);
    }
    if (query.completed != null) {
      params = params.set('completed', query.completed);
    }
    return this.http.get<TodoResponse[]>(this.baseUrl, { params });
  }

  getTodo(id: number): Observable<TodoResponse> {
    return this.http.get<TodoResponse>(`${this.baseUrl}/${id}`);
  }

  getSummary(): Observable<SummaryResponse> {
    return this.http.get<SummaryResponse>(`${this.baseUrl}/summary`);
  }

  create(request: TodoRequest): Observable<TodoResponse> {
    return this.http.post<TodoResponse>(this.baseUrl, request);
  }

  update(id: number, request: TodoRequest): Observable<TodoResponse> {
    return this.http.put<TodoResponse>(`${this.baseUrl}/${id}`, request);
  }

  setCompleted(id: number, completed: boolean): Observable<TodoResponse> {
    return this.http.patch<TodoResponse>(`${this.baseUrl}/${id}/completed`, { completed });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
