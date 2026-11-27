import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TodoListRequest, TodoListResponse } from '../todo-list.models';
import { COLOR_PATTERN, ListFormDialogComponent } from './list-form-dialog.component';

const work: TodoListResponse = {
  id: 1,
  name: 'Work',
  color: '#123456',
  taskCount: 3,
  completedCount: 1,
  createdAt: '',
  updatedAt: '',
};

describe('ListFormDialogComponent', () => {
  let fixture: ComponentFixture<ListFormDialogComponent>;
  let el: HTMLElement;
  let saved: TodoListRequest[];

  async function create(list: TodoListResponse | null = null): Promise<void> {
    TestBed.configureTestingModule({ imports: [ListFormDialogComponent] });
    fixture = TestBed.createComponent(ListFormDialogComponent);
    el = fixture.nativeElement;
    fixture.componentRef.setInput('list', list);
    saved = [];
    fixture.componentInstance.save.subscribe((r) => saved.push(r));
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  function setName(value: string): void {
    const input = el.querySelector<HTMLInputElement>('#list-name')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('requires a name', async () => {
    await create();

    await submit();

    expect(saved).toEqual([]);
    expect(el.querySelector('#list-name-error')?.textContent).toContain('Name is required');
  });

  it('emits the trimmed name and the picked color', async () => {
    await create();
    setName('  Grocery ');
    const yellow = el.querySelectorAll<HTMLInputElement>('.swatch input')[2];
    yellow.click();

    await submit();

    expect(saved).toEqual([{ name: 'Grocery', color: '#FFF38A' }]);
  });

  it('pre-fills when editing and offers the current color if it is not in the palette', async () => {
    await create(work);

    expect(el.querySelector('h2')?.textContent).toContain('Edit list');
    expect(el.querySelector<HTMLInputElement>('#list-name')!.value).toBe('Work');
    const swatches = el.querySelectorAll<HTMLInputElement>('.swatch input');
    expect(swatches[swatches.length - 1].checked).toBe(true);

    await submit();
    expect(saved).toEqual([{ name: 'Work', color: '#123456' }]);
  });

  it('shows a server error such as a duplicate name', async () => {
    await create();
    fixture.componentRef.setInput('serverError', "A list named 'Work' already exists");
    await fixture.whenStable();

    expect(el.querySelector('.alert')?.textContent).toContain('already exists');
  });

  it('accepts the same colors as the backend', () => {
    expect(COLOR_PATTERN.test('#F8DDF7')).toBe(true);
    expect(COLOR_PATTERN.test('#fff')).toBe(true);
    expect(COLOR_PATTERN.test('light-blue')).toBe(true);
    expect(COLOR_PATTERN.test('not a color')).toBe(false);
  });
});
