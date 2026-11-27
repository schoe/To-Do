import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { SubtaskRequest, SubtaskResponse } from './todo.models';

@Injectable({ providedIn: 'root' })
export class SubtaskService {
  private readonly http = inject(HttpClient);

  add(todoId: number, request: SubtaskRequest): Observable<SubtaskResponse> {
    return this.http.post<SubtaskResponse>(this.url(todoId), request);
  }

  update(todoId: number, id: number, request: SubtaskRequest): Observable<SubtaskResponse> {
    return this.http.put<SubtaskResponse>(this.url(todoId, id), request);
  }

  delete(todoId: number, id: number): Observable<void> {
    return this.http.delete<void>(this.url(todoId, id));
  }

  private url(todoId: number, id?: number): string {
    const base = `${environment.apiBaseUrl}/todos/${todoId}/subtasks`;
    return id == null ? base : `${base}/${id}`;
  }
}
