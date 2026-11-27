import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { TodoListResponse } from '../todo-list.models';
import { TodoListService } from '../todo-list.service';
import { ListsPageComponent } from './lists-page.component';

const grocery: TodoListResponse = {
  id: 1,
  name: 'Grocery',
  color: '#F8DDF7',
  taskCount: 15,
  completedCount: 7,
  createdAt: '',
  updatedAt: '',
};

describe('ListsPageComponent', () => {
  let fixture: ComponentFixture<ListsPageComponent>;
  let el: HTMLElement;
  let listService: { getLists: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> };

  async function setup(): Promise<void> {
    TestBed.configureTestingModule({
      imports: [ListsPageComponent],
      providers: [provideRouter([]), { provide: TodoListService, useValue: listService }],
    });
    fixture = TestBed.createComponent(ListsPageComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  }

  beforeEach(() => {
    listService = { getLists: vi.fn(() => of([grocery])), create: vi.fn() };
  });

  it('shows one card per list with counts', async () => {
    await setup();

    const card = el.querySelector('app-list-card a')!;
    expect(card.textContent).toContain('Grocery');
    expect(card.textContent).toContain('15 tasks');
    expect(card.textContent).toContain('7 Completed');
    expect(card.getAttribute('href')).toBe('/lists/1');
  });

  it('shows the empty state', async () => {
    listService.getLists.mockReturnValue(of([]));
    await setup();

    expect(el.querySelector('.state--empty')?.textContent).toContain('No lists yet');
  });

  it('shows an error with Retry', async () => {
    listService.getLists.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    await setup();

    expect(el.querySelector('.state--error')?.textContent).toContain("Couldn't load lists");

    listService.getLists.mockReturnValue(of([grocery]));
    el.querySelector<HTMLButtonElement>('.retry-btn')!.click();
    await fixture.whenStable();

    expect(el.querySelectorAll('app-list-card').length).toBe(1);
  });

  it('creates a list and reloads', async () => {
    listService.create.mockReturnValue(of({ ...grocery, id: 2, name: 'Work' }));
    await setup();

    el.querySelector<HTMLButtonElement>('.new-btn')!.click();
    await fixture.whenStable();
    expect(el.querySelector('app-list-form-dialog')).not.toBeNull();

    const loadsBefore = listService.getLists.mock.calls.length;
    fixture.componentInstance['create']({ name: 'Work', color: '#B4C4FF' });
    await fixture.whenStable();

    expect(listService.create).toHaveBeenCalledWith({ name: 'Work', color: '#B4C4FF' });
    expect(el.querySelector('app-list-form-dialog')).toBeNull();
    expect(listService.getLists.mock.calls.length).toBeGreaterThan(loadsBefore);
  });

  it('keeps the form open and shows a duplicate-name error', async () => {
    listService.create.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { status: 409, error: 'Conflict', message: "A list named 'Grocery' already exists", fieldErrors: [] },
          }),
      ),
    );
    await setup();
    el.querySelector<HTMLButtonElement>('.new-btn')!.click();
    await fixture.whenStable();

    fixture.componentInstance['create']({ name: 'Grocery', color: '#B4C4FF' });
    await fixture.whenStable();

    expect(el.querySelector('app-list-form-dialog .alert')?.textContent).toContain('already exists');
  });
});
