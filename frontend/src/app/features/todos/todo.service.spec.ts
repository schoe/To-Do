import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TodoResponse } from './todo.models';
import { TodoService } from './todo.service';

const sampleTodo: TodoResponse = {
  id: 1,
  title: 'Shop for groceries',
  description: null,
  dueDate: '2026-11-27',
  dueTime: '18:00:00',
  completed: false,
  completedAt: null,
  listId: 3,
  listName: 'Grocery',
  listColor: '#F8DDF7',
  subtasks: [{ id: 10, title: 'Rice', completed: false }],
  createdAt: '2026-11-27T10:00:00Z',
  updatedAt: '2026-11-27T10:00:00Z',
};

describe('TodoService', () => {
  let service: TodoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TodoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists todos without query params by default', () => {
    let result: TodoResponse[] | undefined;
    service.getTodos().subscribe((todos) => (result = todos));

    const req = http.expectOne('/api/todos');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys()).toEqual([]);
    req.flush([sampleTodo]);

    expect(result).toEqual([sampleTodo]);
  });

  it('passes filter, listId and completed as query params', () => {
    service.getTodos({ filter: 'overdue', listId: 3, completed: false }).subscribe();

    const req = http.expectOne((r) => r.url === '/api/todos');
    expect(req.request.params.get('filter')).toBe('overdue');
    expect(req.request.params.get('listId')).toBe('3');
    expect(req.request.params.get('completed')).toBe('false');
    req.flush([]);
  });

  it('gets one todo', () => {
    service.getTodo(1).subscribe((todo) => expect(todo).toEqual(sampleTodo));

    const req = http.expectOne('/api/todos/1');
    expect(req.request.method).toBe('GET');
    req.flush(sampleTodo);
  });

  it('gets the summary counts', () => {
    const summary = { today: 6, scheduled: 5, all: 14, overdue: 3, completed: 9 };
    service.getSummary().subscribe((s) => expect(s).toEqual(summary));

    http.expectOne('/api/todos/summary').flush(summary);
  });

  it('creates a todo with POST', () => {
    const body = { title: 'Read book', dueDate: '2026-11-28', dueTime: '22:30', subtasks: [{ title: 'Ch. 1' }] };
    service.create(body).subscribe();

    const req = http.expectOne('/api/todos');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush(sampleTodo, { status: 201, statusText: 'Created' });
  });

  it('updates a todo with PUT', () => {
    service.update(1, { title: 'New title', listId: null }).subscribe();

    const req = http.expectOne('/api/todos/1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ title: 'New title', listId: null });
    req.flush(sampleTodo);
  });

  it('sets completed with PATCH', () => {
    service.setCompleted(1, true).subscribe();

    const req = http.expectOne('/api/todos/1/completed');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ completed: true });
    req.flush({ ...sampleTodo, completed: true });
  });

  it('deletes a todo', () => {
    let done = false;
    service.delete(1).subscribe(() => (done = true));

    const req = http.expectOne('/api/todos/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(done).toBe(true);
  });

  it('surfaces API errors to the caller', () => {
    let status: number | undefined;
    service.getTodo(42).subscribe({ error: (e) => (status = e.status) });

    http.expectOne('/api/todos/42').flush(
      { status: 404, error: 'Not Found', message: 'Task with id 42 not found', fieldErrors: [] },
      { status: 404, statusText: 'Not Found' },
    );

    expect(status).toBe(404);
  });
});
