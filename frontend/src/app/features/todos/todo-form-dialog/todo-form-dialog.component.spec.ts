import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { TodoRequest, TodoResponse } from '../todo.models';
import { TodoFormDialogComponent } from './todo-form-dialog.component';

describe('TodoFormDialogComponent', () => {
  let fixture: ComponentFixture<TodoFormDialogComponent>;
  let el: HTMLElement;
  let saved: TodoRequest[];

  function setValue(selector: string, value: string): void {
    const input = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submit(): Promise<void> {
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  async function create(todo: TodoResponse | null = null): Promise<void> {
    fixture = TestBed.createComponent(TodoFormDialogComponent);
    el = fixture.nativeElement;
    fixture.componentRef.setInput('todo', todo);
    fixture.componentRef.setInput('lists', [
      { id: 3, name: 'Grocery', color: '#F8DDF7', taskCount: 0, completedCount: 0, createdAt: '', updatedAt: '' },
    ]);
    saved = [];
    fixture.componentInstance.save.subscribe((r) => saved.push(r));
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TodoFormDialogComponent] });
  });

  it('requires a title and shows the message next to the field', async () => {
    await create();
    setValue('#todo-title', '   ');

    await submit();

    expect(saved).toEqual([]);
    expect(el.querySelector('#todo-title-error')?.textContent).toContain('Title is required');
    expect(el.querySelector('#todo-title')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('pre-fills a new task with today and the time 5 minutes from now', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 28, 14, 30));
    try {
      await create();
    } finally {
      vi.useRealTimers();
    }

    expect(el.querySelector<HTMLInputElement>('#todo-due-date')!.value).toBe('2026-11-28');
    expect(el.querySelector<HTMLInputElement>('#todo-due-time')!.value).toBe('14:35');
  });

  it('lets the default due date and time be cleared', async () => {
    await create();
    setValue('#todo-title', 'Someday');
    setValue('#todo-due-date', '');
    setValue('#todo-due-time', '');

    await submit();

    expect(saved).toEqual([{ title: 'Someday', description: null, dueDate: null, dueTime: null, listId: null, subtasks: [] }]);
  });

  it('opens the time wheel from the Due time field and writes the picked time back', async () => {
    await create();
    const time = el.querySelector<HTMLInputElement>('#todo-due-time')!;

    time.click();
    await fixture.whenStable();
    expect(time.getAttribute('aria-expanded')).toBe('true');
    const hours = el.querySelectorAll<HTMLElement>('app-time-wheel [aria-label="Hour"] [role=option]');
    hours[7].click(); // 8
    await fixture.whenStable();

    expect(time.value.startsWith('08:') || time.value.startsWith('20:')).toBe(true);
  });

  it('closes only the time wheel on Escape in the time field', async () => {
    await create();
    const time = el.querySelector<HTMLInputElement>('#todo-due-time')!;
    time.click();
    await fixture.whenStable();

    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    time.dispatchEvent(event);
    await fixture.whenStable();

    expect(el.querySelector('app-time-wheel')).toBeNull();
    expect(event.defaultPrevented).toBe(true);
  });

  it('fills today when a time is picked without a date', async () => {
    await create();
    setValue('#todo-due-date', '');
    setValue('#todo-due-time', '');

    el.querySelector<HTMLButtonElement>('.time-input__btn')!.click();
    await fixture.whenStable();

    expect(el.querySelector<HTMLInputElement>('#todo-due-time')!.value).not.toBe('');
    expect(el.querySelector<HTMLInputElement>('#todo-due-date')!.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('rejects a due time without a due date', async () => {
    await create();
    setValue('#todo-title', 'Call mom');
    setValue('#todo-due-date', '');
    setValue('#todo-due-time', '10:00');

    await submit();

    expect(saved).toEqual([]);
    expect(el.querySelector('#todo-due-time-error')?.textContent).toContain('Set a due date');
  });

  it('emits a trimmed create request with sub-tasks', async () => {
    await create();
    setValue('#todo-title', '  Shop for groceries ');
    setValue('#todo-due-date', '2026-11-27');
    setValue('#todo-due-time', '18:00');
    el.querySelector<HTMLButtonElement>('.subtasks .link-btn')!.click();
    await fixture.whenStable();
    setValue('#subtask-0', ' Rice ');

    await submit();

    expect(saved).toEqual([
      {
        title: 'Shop for groceries',
        description: null,
        dueDate: '2026-11-27',
        dueTime: '18:00',
        listId: null,
        subtasks: [{ title: 'Rice' }],
      },
    ]);
  });

  it('pre-fills the form when editing and omits sub-tasks from the request', async () => {
    await create({
      id: 1,
      title: 'Read book',
      description: 'Chapter 3',
      dueDate: '2026-11-26',
      dueTime: '22:30:00',
      completed: false,
      completedAt: null,
      listId: 3,
      listName: 'Grocery',
      listColor: '#F8DDF7',
      subtasks: [],
      createdAt: '',
      updatedAt: '',
    });

    expect(el.querySelector('h2')?.textContent).toContain('Edit task');
    expect(el.querySelector<HTMLInputElement>('#todo-due-time')!.value).toBe('22:30');
    expect(el.querySelector('.subtasks')).toBeNull();

    await submit();

    expect(saved).toEqual([
      { title: 'Read book', description: 'Chapter 3', dueDate: '2026-11-26', dueTime: '22:30', listId: 3 },
    ]);
  });

  it('shows server field errors', async () => {
    await create();
    fixture.componentRef.setInput('serverError', 'Validation failed');
    fixture.componentRef.setInput('serverFieldErrors', { title: 'must not be blank' });
    await fixture.whenStable();

    expect(el.querySelector('.alert')?.textContent).toContain('Validation failed');
    expect(el.querySelector('#todo-title-error')?.textContent).toContain('must not be blank');
  });

  it('emits closed on Cancel', async () => {
    await create();
    let closed = 0;
    fixture.componentInstance.closed.subscribe(() => closed++);

    el.querySelector<HTMLButtonElement>('.btn--secondary')!.click();

    expect(closed).toBe(1);
  });
});
