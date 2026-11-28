import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ConfirmService } from '../../../core/confirm/confirm.service';
import { ProfileService } from '../../../core/profile/profile.service';
import { TodoListService } from '../../lists/todo-list.service';
import { SubtaskService } from '../subtask.service';
import { SummaryResponse, TodoQuery, TodoResponse } from '../todo.models';
import { TodoService } from '../todo.service';
import { FADE_OUT_MS } from '../todo-item/todo-item.component';
import { HomePageComponent } from './home-page.component';

const todo: TodoResponse = {
  id: 1,
  title: 'Project retrospective',
  description: null,
  dueDate: null,
  dueTime: null,
  completed: false,
  completedAt: null,
  listId: null,
  listName: null,
  listColor: null,
  subtasks: [],
  createdAt: '',
  updatedAt: '',
};

describe('HomePageComponent', () => {
  let fixture: ComponentFixture<HomePageComponent>;
  let el: HTMLElement;
  let todoService: {
    getTodos: ReturnType<typeof vi.fn<(q?: TodoQuery) => Observable<TodoResponse[]>>>;
    getSummary: ReturnType<typeof vi.fn<() => Observable<SummaryResponse>>>;
    setCompleted: ReturnType<typeof vi.fn<(id: number, completed: boolean) => Observable<TodoResponse>>>;
    delete: ReturnType<typeof vi.fn<(id: number) => Observable<void>>>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };

  /** @param waitForData false when a request is deliberately left pending (whenStable would never resolve). */
  async function setup(waitForData = true): Promise<void> {
    TestBed.configureTestingModule({
      imports: [HomePageComponent],
      providers: [
        provideRouter([]),
        { provide: TodoService, useValue: todoService },
        { provide: SubtaskService, useValue: { add: vi.fn(), update: vi.fn(), delete: vi.fn() } },
        { provide: ProfileService, useValue: { greeting: signal('Hello, Jack'), edit: vi.fn() } },
        { provide: TodoListService, useValue: { getLists: () => of([]) } },
      ],
    });
    fixture = TestBed.createComponent(HomePageComponent);
    el = fixture.nativeElement;
    if (waitForData) {
      await fixture.whenStable();
    } else {
      fixture.detectChanges();
    }
  }

  /** The row fades out before the change is sent (TodoItemComponent). */
  async function afterFade(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, FADE_OUT_MS + 20));
    await fixture.whenStable();
  }

  beforeEach(() => {
    todoService = {
      getTodos: vi.fn(() => of([todo])),
      getSummary: vi.fn(() => of({ today: 1, scheduled: 0, all: 1, overdue: 0, completed: 4 })),
      setCompleted: vi.fn(() => of({ ...todo, completed: true })),
      delete: vi.fn(() => of(undefined)),
      create: vi.fn(),
      update: vi.fn(),
    };
  });

  it('shows the greeting, counts and today\'s tasks by default', async () => {
    await setup();

    expect(el.querySelector('.greeting .greeting-btn__text')?.textContent).toBe('Hello, Jack');
    expect(el.querySelector('.subtitle')?.textContent).toContain('You have work today');
    expect(todoService.getTodos).toHaveBeenCalledWith({ filter: 'today' });
    expect(el.querySelector('#tasks-heading')?.textContent).toContain("Today's Task");
    expect(el.querySelectorAll('app-todo-item').length).toBe(1);
  });

  it('says nothing is due when Today and Overdue are 0', async () => {
    todoService.getSummary.mockReturnValue(of({ today: 0, scheduled: 2, all: 2, overdue: 0, completed: 4 }));
    await setup();

    expect(el.querySelector('.subtitle')?.textContent).toContain('Nothing due today');
  });

  it('shows a loading state while tasks load', async () => {
    const pending = new Subject<TodoResponse[]>();
    todoService.getTodos.mockReturnValue(pending);
    await setup(false);

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Loading');
  });

  it('shows the empty state', async () => {
    todoService.getTodos.mockReturnValue(of([]));
    await setup();

    expect(el.querySelector('.state--empty')?.textContent).toContain('Nothing due today. Enjoy!');
  });

  it('shows an error with Retry, and Retry reloads', async () => {
    todoService.getTodos.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    await setup();

    expect(el.querySelector('.state--error')?.textContent).toContain('Cannot reach the server');

    todoService.getTodos.mockReturnValue(of([todo]));
    el.querySelector<HTMLButtonElement>('.retry-btn')!.click();
    await fixture.whenStable();

    expect(el.querySelector('.state--error')).toBeNull();
    expect(el.querySelectorAll('app-todo-item').length).toBe(1);
  });

  it('shows completed tasks under the full-width Completed tile', async () => {
    todoService.getTodos.mockReturnValue(of([]));
    await setup();

    const tiles = Array.from(el.querySelectorAll<HTMLButtonElement>('.tile'));
    expect(tiles.map((t) => t.getAttribute('aria-label'))).toEqual([
      'Today: 1 tasks',
      'Scheduled: 0 tasks',
      'All: 1 tasks',
      'Overdue: 0 tasks',
      'Completed: 4 tasks',
    ]);
    const completedTile = tiles[4];
    expect(completedTile.classList).toContain('tile--completed');

    completedTile.click();
    await fixture.whenStable();

    expect(todoService.getTodos).toHaveBeenLastCalledWith({ filter: 'completed' });
    expect(el.querySelector('#tasks-heading')?.textContent).toContain('Completed');
    expect(el.querySelector('.state--empty')?.textContent).toContain('Nothing completed yet');
  });

  it('uses the filter from the URL', async () => {
    await setup();
    fixture.componentRef.setInput('filter', 'scheduled');
    await fixture.whenStable();

    expect(todoService.getTodos).toHaveBeenLastCalledWith({ filter: 'scheduled' });
    expect(el.querySelector('#tasks-heading')?.textContent).toContain('Scheduled');
  });

  it('loads the selected filter when a tile is clicked', async () => {
    await setup();

    const overdueTile = Array.from(el.querySelectorAll<HTMLButtonElement>('.tile')).find((b) =>
      b.textContent?.includes('Overdue'),
    )!;
    overdueTile.click();
    await fixture.whenStable();

    expect(todoService.getTodos).toHaveBeenLastCalledWith({ filter: 'overdue' });
    expect(el.querySelector('#tasks-heading')?.textContent).toContain('Overdue');
    expect(overdueTile.getAttribute('aria-pressed')).toBe('true');
  });

  it('completes a task and reloads tasks and counts', async () => {
    await setup();
    const todoCalls = todoService.getTodos.mock.calls.length;
    const summaryCalls = todoService.getSummary.mock.calls.length;

    el.querySelector<HTMLInputElement>('.check__input')!.click();
    await afterFade();

    expect(todoService.setCompleted).toHaveBeenCalledWith(1, true);
    expect(todoService.getTodos.mock.calls.length).toBeGreaterThan(todoCalls);
    expect(todoService.getSummary.mock.calls.length).toBeGreaterThan(summaryCalls);
  });

  it('shows an error when an action fails', async () => {
    todoService.setCompleted.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { status: 404, error: 'Not Found', message: 'Task with id 1 not found', fieldErrors: [] },
          }),
      ),
    );
    await setup();

    el.querySelector<HTMLInputElement>('.check__input')!.click();
    await afterFade();

    expect(el.querySelector('.alert')?.textContent).toContain('Task with id 1 not found');
  });

  it('asks before deleting', async () => {
    await setup();
    const ask = vi.spyOn(TestBed.inject(ConfirmService), 'ask').mockResolvedValue(false);

    const actions = fixture.componentInstance['actions'];
    await actions.deleteTodo(todo);
    expect(ask.mock.calls[0][0]).toMatchObject({ title: 'Delete task?', danger: true });
    expect(todoService.delete).not.toHaveBeenCalled();

    ask.mockResolvedValue(true);
    await actions.deleteTodo(todo);
    expect(todoService.delete).toHaveBeenCalledWith(1);
  });

  it('opens the add form from the + button', async () => {
    await setup();

    el.querySelector<HTMLButtonElement>('.fab')!.click();
    await fixture.whenStable();

    expect(el.querySelector('app-todo-form-dialog')).not.toBeNull();
    expect(el.querySelector('#todo-form-title')?.textContent).toContain('Add task');
  });
});
