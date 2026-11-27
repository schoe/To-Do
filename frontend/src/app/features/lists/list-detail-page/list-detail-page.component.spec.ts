import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { ConfirmService } from '../../../core/confirm/confirm.service';
import { SubtaskService } from '../../todos/subtask.service';
import { TodoResponse } from '../../todos/todo.models';
import { TodoService } from '../../todos/todo.service';
import { TodoListResponse } from '../todo-list.models';
import { TodoListService } from '../todo-list.service';
import { ListDetailPageComponent } from './list-detail-page.component';

const grocery: TodoListResponse = {
  id: 3,
  name: 'Grocery',
  color: '#F8DDF7',
  taskCount: 2,
  completedCount: 1,
  createdAt: '',
  updatedAt: '',
};

function makeTodo(id: number, title: string, completed: boolean): TodoResponse {
  return {
    id,
    title,
    description: null,
    dueDate: null,
    dueTime: null,
    completed,
    completedAt: completed ? '2026-11-27T10:00:00Z' : null,
    listId: 3,
    listName: 'Grocery',
    listColor: '#F8DDF7',
    subtasks: [],
    createdAt: '',
    updatedAt: '',
  };
}

describe('ListDetailPageComponent', () => {
  let fixture: ComponentFixture<ListDetailPageComponent>;
  let el: HTMLElement;
  let listService: { getLists: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn>; delete: ReturnType<typeof vi.fn> };
  let todoService: { getTodos: ReturnType<typeof vi.fn> };

  async function setup(id: string): Promise<void> {
    TestBed.configureTestingModule({
      imports: [ListDetailPageComponent],
      providers: [
        provideRouter([]),
        { provide: TodoListService, useValue: listService },
        { provide: TodoService, useValue: todoService },
        { provide: SubtaskService, useValue: {} },
      ],
    });
    fixture = TestBed.createComponent(ListDetailPageComponent);
    fixture.componentRef.setInput('id', id);
    el = fixture.nativeElement;
    await fixture.whenStable();
  }

  beforeEach(() => {
    listService = { getLists: vi.fn(() => of([grocery])), update: vi.fn(), delete: vi.fn(() => of(undefined)) };
    todoService = {
      getTodos: vi.fn(() => of([makeTodo(1, 'Rice', false), makeTodo(2, 'Milk', true)])),
    };
  });

  it('loads the tasks of this list and splits open and completed', async () => {
    await setup('3');

    expect(todoService.getTodos).toHaveBeenCalledWith({ listId: 3 });
    expect(el.querySelector('h1')?.textContent).toContain('Grocery');
    expect(el.querySelector('#open-heading')?.textContent).toContain('To do (1)');
    expect(el.querySelector('#done-heading')?.textContent).toContain('Completed (1)');
    expect(el.querySelectorAll('app-todo-item').length).toBe(2);
  });

  it('shows not found for an unknown list', async () => {
    await setup('99');

    expect(el.querySelector('[role="alert"]')?.textContent).toContain("doesn't exist");
  });

  it('shows not found for a non-numeric id without calling the tasks API', async () => {
    await setup('abc');

    expect(el.querySelector('[role="alert"]')?.textContent).toContain("doesn't exist");
    expect(todoService.getTodos).not.toHaveBeenCalled();
  });

  it('shows the empty state', async () => {
    todoService.getTodos.mockReturnValue(of([]));
    await setup('3');

    expect(el.textContent).toContain('No tasks in this list yet');
  });

  it('opens the add form with this list pre-selected', async () => {
    await setup('3');

    el.querySelector<HTMLButtonElement>('.fab')!.click();
    await fixture.whenStable();

    expect(el.querySelector<HTMLSelectElement>('#todo-list')!.selectedOptions[0].textContent).toContain('Grocery');
  });

  it('deletes the list after confirming and goes back to all lists', async () => {
    await setup('3');
    const ask = vi.spyOn(TestBed.inject(ConfirmService), 'ask').mockResolvedValue(true);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    el.querySelector<HTMLButtonElement>('.pill--danger')!.click();
    await fixture.whenStable();

    expect(ask.mock.calls[0][0].message).toContain('2 tasks will be kept');
    expect(listService.delete).toHaveBeenCalledWith(3);
    expect(navigate).toHaveBeenCalledWith(['/lists']);
  });

  it('does not delete when the confirm is cancelled', async () => {
    await setup('3');
    vi.spyOn(TestBed.inject(ConfirmService), 'ask').mockResolvedValue(false);

    el.querySelector<HTMLButtonElement>('.pill--danger')!.click();
    await fixture.whenStable();

    expect(listService.delete).not.toHaveBeenCalled();
  });

  it('names the open list in the page title', async () => {
    await setup('3');

    expect(document.title).toBe('Grocery · My To-Do');
  });
});
