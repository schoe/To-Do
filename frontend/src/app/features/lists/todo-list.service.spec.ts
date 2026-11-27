import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TodoListResponse } from './todo-list.models';
import { TodoListService } from './todo-list.service';

const grocery: TodoListResponse = {
  id: 1,
  name: 'Grocery',
  color: '#F8DDF7',
  taskCount: 15,
  completedCount: 7,
  createdAt: '2026-11-27T10:00:00Z',
  updatedAt: '2026-11-27T10:00:00Z',
};

describe('TodoListService', () => {
  let service: TodoListService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TodoListService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets all lists', () => {
    service.getLists().subscribe((lists) => expect(lists).toEqual([grocery]));

    const req = http.expectOne('/api/lists');
    expect(req.request.method).toBe('GET');
    req.flush([grocery]);
  });

  it('creates a list with POST', () => {
    service.create({ name: 'Grocery', color: '#F8DDF7' }).subscribe();

    const req = http.expectOne('/api/lists');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'Grocery', color: '#F8DDF7' });
    req.flush(grocery, { status: 201, statusText: 'Created' });
  });

  it('updates a list with PUT', () => {
    service.update(1, { name: 'Food', color: 'pink' }).subscribe();

    const req = http.expectOne('/api/lists/1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name: 'Food', color: 'pink' });
    req.flush({ ...grocery, name: 'Food', color: 'pink' });
  });

  it('deletes a list', () => {
    service.delete(1).subscribe();

    const req = http.expectOne('/api/lists/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
