import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { SubtaskService } from './subtask.service';

describe('SubtaskService', () => {
  let service: SubtaskService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SubtaskService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('adds a sub-task with POST', () => {
    service.add(1, { title: 'Rice' }).subscribe((s) => expect(s.id).toBe(5));

    const req = http.expectOne('/api/todos/1/subtasks');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ title: 'Rice' });
    req.flush({ id: 5, title: 'Rice', completed: false });
  });

  it('updates a sub-task with PUT', () => {
    service.update(1, 5, { title: 'Rice', completed: true }).subscribe();

    const req = http.expectOne('/api/todos/1/subtasks/5');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ title: 'Rice', completed: true });
    req.flush({ id: 5, title: 'Rice', completed: true });
  });

  it('deletes a sub-task', () => {
    service.delete(1, 5).subscribe();

    const req = http.expectOne('/api/todos/1/subtasks/5');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
