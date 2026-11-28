import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { TodoResponse } from '../todo.models';
import { FADE_OUT_MS, SubtaskToggle, TodoItemComponent } from './todo-item.component';

function makeTodo(overrides: Partial<TodoResponse> = {}): TodoResponse {
  return {
    id: 1,
    title: 'Shop for groceries',
    description: null,
    dueDate: '2026-11-27',
    dueTime: '18:00:00',
    completed: false,
    completedAt: null,
    listId: null,
    listName: null,
    listColor: null,
    subtasks: [{ id: 10, title: 'Rice', completed: false }],
    createdAt: '2026-11-27T10:00:00Z',
    updatedAt: '2026-11-27T10:00:00Z',
    ...overrides,
  };
}

describe('TodoItemComponent', () => {
  let fixture: ComponentFixture<TodoItemComponent>;
  let el: HTMLElement;

  async function render(todo: TodoResponse, now = new Date(2026, 10, 27, 12, 0)): Promise<void> {
    fixture.componentRef.setInput('todo', todo);
    fixture.componentRef.setInput('now', now);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TodoItemComponent] });
    fixture = TestBed.createComponent(TodoItemComponent);
    el = fixture.nativeElement;
  });

  it('shows title, "Today" and the time', async () => {
    await render(makeTodo());

    expect(el.querySelector('.title')?.textContent).toContain('Shop for groceries');
    expect(el.querySelector('.meta')?.textContent).toContain('Today');
    expect(el.querySelector('.meta')?.classList).not.toContain('meta--overdue');
  });

  it('highlights overdue tasks', async () => {
    await render(makeTodo({ dueDate: '2026-11-26', dueTime: null }));

    const meta = el.querySelector('.meta');
    expect(meta?.textContent).toContain('Yesterday');
    expect(meta?.classList).toContain('meta--overdue');
    expect(meta?.textContent).toContain('(overdue)');
  });

  it('shows when a completed task was done', async () => {
    await render(makeTodo({ completed: true, completedAt: new Date(2026, 10, 27, 9, 5).toISOString() }));

    expect(el.querySelector('.done')?.textContent).toContain('Done Today');
    expect(el.querySelector('.item')?.classList).toContain('item--done');
  });

  it('has no done line for open tasks', async () => {
    await render(makeTodo());

    expect(el.querySelector('.done')).toBeNull();
  });

  it('hides the date line when there is no due date', async () => {
    await render(makeTodo({ dueDate: null, dueTime: null }));

    expect(el.querySelector('.meta')).toBeNull();
  });

  describe('completing', () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });

    it('fades the row out for 0.5s, then emits completedChange', async () => {
      await render(makeTodo());
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const emitted: boolean[] = [];
      fixture.componentInstance.completedChange.subscribe((v) => emitted.push(v));

      el.querySelector<HTMLInputElement>('.check__input')!.click();
      fixture.detectChanges();

      expect(el.querySelector('.item')!.classList).toContain('item--fading');
      expect(el.querySelector<HTMLInputElement>('.check__input')!.disabled).toBe(true);
      vi.advanceTimersByTime(FADE_OUT_MS - 1);
      expect(emitted).toEqual([]);
      vi.advanceTimersByTime(1);
      expect(emitted).toEqual([true]);
    });

    it('shows the row again if the reloaded task is still here (e.g. the save failed)', async () => {
      await render(makeTodo());
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      el.querySelector<HTMLInputElement>('.check__input')!.click();
      vi.advanceTimersByTime(FADE_OUT_MS);
      vi.useRealTimers();

      await render(makeTodo()); // the page reloaded: same task, new object, still not done

      expect(el.querySelector('.item')!.classList).not.toContain('item--fading');
      expect(el.querySelector<HTMLInputElement>('.check__input')!.checked).toBe(false);
    });

    it('emits right away when the user prefers reduced motion', async () => {
      vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }) as MediaQueryList);
      await render(makeTodo());
      const emitted: boolean[] = [];
      fixture.componentInstance.completedChange.subscribe((v) => emitted.push(v));

      el.querySelector<HTMLInputElement>('.check__input')!.click();

      expect(emitted).toEqual([true]);
    });
  });

  it('emits subtaskToggle with the sub-task', async () => {
    await render(makeTodo());
    const emitted: SubtaskToggle[] = [];
    fixture.componentInstance.subtaskToggle.subscribe((v) => emitted.push(v));

    el.querySelector<HTMLInputElement>('.subtask input')!.click();

    expect(emitted).toEqual([{ subtask: { id: 10, title: 'Rice', completed: false }, completed: true }]);
  });

  it('opens the menu and emits edit / delete', async () => {
    await render(makeTodo());
    let edits = 0;
    let deletes = 0;
    fixture.componentInstance.editRequested.subscribe(() => edits++);
    fixture.componentInstance.deleteRequested.subscribe(() => deletes++);

    const menuButton = el.querySelector<HTMLButtonElement>('.menu__toggle')!;
    menuButton.click();
    await fixture.whenStable();
    expect(menuButton.getAttribute('aria-expanded')).toBe('true');

    const items = el.querySelectorAll<HTMLButtonElement>('.menu__item');
    items[0].click();
    await fixture.whenStable();
    expect(edits).toBe(1);
    expect(el.querySelector('.menu__list')).toBeNull();
    expect(document.activeElement).toBe(menuButton);

    menuButton.click();
    await fixture.whenStable();
    el.querySelectorAll<HTMLButtonElement>('.menu__item')[1].click();
    expect(deletes).toBe(1);
  });

  it('adds a trimmed sub-task and rejects a blank one', async () => {
    await render(makeTodo());
    const emitted: string[] = [];
    fixture.componentInstance.subtaskAdd.subscribe((v) => emitted.push(v));

    el.querySelector<HTMLButtonElement>('.pill-btn')!.click();
    await fixture.whenStable();
    const input = el.querySelector<HTMLInputElement>('.subtask-input')!;
    const form = el.querySelector<HTMLFormElement>('.subtask-form')!;

    input.value = '   ';
    input.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(emitted).toEqual([]);
    expect(el.querySelector('.field-error')).not.toBeNull();

    input.value = '  Meat ';
    input.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(emitted).toEqual(['Meat']);
    expect(el.querySelector('.subtask-form')).toBeNull();
  });
});
