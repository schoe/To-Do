import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { TodoListResponse } from '../../../features/lists/todo-list.models';
import { TodoListService } from '../../../features/lists/todo-list.service';
import { TodoService } from '../../../features/todos/todo.service';
import { DataSync } from '../../data/data-sync.service';
import { ProfileService } from '../../profile/profile.service';
import { SidebarComponent } from './sidebar.component';

@Component({ template: '' })
class EmptyPage {}

const grocery: TodoListResponse = {
  id: 3,
  name: 'Grocery',
  color: '#F8DDF7',
  taskCount: 15,
  completedCount: 7,
  createdAt: '',
  updatedAt: '',
};

describe('SidebarComponent', () => {
  let todoService: { getSummary: ReturnType<typeof vi.fn> };
  let listService: { getLists: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> };

  async function setup(url = '/') {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: EmptyPage },
          { path: 'lists', component: EmptyPage },
          { path: 'lists/:id', component: EmptyPage },
        ]),
        { provide: TodoService, useValue: todoService },
        { provide: ProfileService, useValue: { greeting: signal('Hello, Jack'), edit: vi.fn() } },
        { provide: TodoListService, useValue: listService },
      ],
    });
    const harness = await RouterTestingHarness.create(url);
    const fixture = TestBed.createComponent(SidebarComponent);
    await fixture.whenStable();
    return { harness, fixture, el: fixture.nativeElement as HTMLElement };
  }

  beforeEach(() => {
    todoService = { getSummary: vi.fn(() => of({ today: 2, scheduled: 0, all: 2, overdue: 0, completed: 4 })) };
    listService = { getLists: vi.fn(() => of([grocery])), create: vi.fn() };
  });

  it('shows the greeting, counts and lists with completed/total', async () => {
    const { el } = await setup();

    expect(el.querySelector('.greeting .greeting-btn__text')?.textContent).toBe('Hello, Jack');
    expect(el.querySelector('.greeting')?.textContent).toContain('You have work today');
    const link = el.querySelector<HTMLAnchorElement>('.list-link')!;
    expect(link.textContent).toContain('Grocery');
    expect(link.textContent).toContain('7/15');
    expect(link.getAttribute('href')).toBe('/lists/3');
  });

  it('highlights the Home filter from the URL and none elsewhere', async () => {
    const { harness, fixture, el } = await setup('/?filter=overdue');
    const pressed = () =>
      Array.from(el.querySelectorAll('.tile'))
        .filter((t) => t.getAttribute('aria-pressed') === 'true')
        .map((t) => t.getAttribute('aria-label')?.split(':')[0]);

    expect(pressed()).toEqual(['Overdue']);

    await harness.navigateByUrl('/lists/3');
    await fixture.whenStable();
    expect(pressed()).toEqual([]);
  });

  it('navigates to Home with the filter when a tile is clicked', async () => {
    const { fixture, el } = await setup('/lists');

    Array.from(el.querySelectorAll<HTMLButtonElement>('.tile'))
      .find((t) => t.textContent?.includes('Scheduled'))!
      .click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/?filter=scheduled');
  });

  it('reloads counts and lists when data changes elsewhere', async () => {
    const { fixture } = await setup();
    const summaryCalls = todoService.getSummary.mock.calls.length;
    const listCalls = listService.getLists.mock.calls.length;

    TestBed.inject(DataSync).changed();
    await fixture.whenStable();

    expect(todoService.getSummary.mock.calls.length).toBe(summaryCalls + 1);
    expect(listService.getLists.mock.calls.length).toBe(listCalls + 1);
  });

  it('creates a list and opens it', async () => {
    listService.create.mockReturnValue(of({ ...grocery, id: 9, name: 'Work' }));
    const { fixture, el } = await setup();

    el.querySelector<HTMLButtonElement>('button.nav-btn')!.click();
    await fixture.whenStable();
    expect(el.querySelector('app-list-form-dialog')).not.toBeNull();

    fixture.componentInstance['create']({ name: 'Work', color: '#B4C4FF' });
    await fixture.whenStable();

    expect(listService.create).toHaveBeenCalledWith({ name: 'Work', color: '#B4C4FF' });
    expect(TestBed.inject(Router).url).toBe('/lists/9');
    expect(el.querySelector('app-list-form-dialog')).toBeNull();
  });
});
