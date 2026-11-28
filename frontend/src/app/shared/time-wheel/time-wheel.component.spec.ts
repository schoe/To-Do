import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HourCycle } from './time-wheel';
import { TimeWheelComponent } from './time-wheel.component';

describe('TimeWheelComponent', () => {
  let fixture: ComponentFixture<TimeWheelComponent>;
  let el: HTMLElement;
  let changes: string[];
  let closed: number;

  async function create(value = '09:25', hourCycle: HourCycle = 12): Promise<void> {
    TestBed.configureTestingModule({ imports: [TimeWheelComponent] });
    fixture = TestBed.createComponent(TimeWheelComponent);
    el = fixture.nativeElement;
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('hourCycle', hourCycle);
    changes = [];
    closed = 0;
    // Like the form does: the new value comes back in as the input.
    fixture.componentInstance.valueChange.subscribe((v) => {
      changes.push(v);
      fixture.componentRef.setInput('value', v);
    });
    fixture.componentInstance.closed.subscribe(() => closed++);
    await fixture.whenStable();
  }

  const column = (label: string) => el.querySelector<HTMLElement>(`[role=listbox][aria-label="${label}"]`)!;
  const selected = (label: string) => column(label).querySelector('[aria-selected=true]')?.textContent?.trim();

  function key(target: HTMLElement, key: string): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  }

  it('selects the current time in each column', async () => {
    await create('21:05');

    expect(selected('Hour')).toBe('9');
    expect(selected('Minute')).toBe('05');
    expect(selected('AM or PM')).toBe('PM');
    expect(column('Hour').getAttribute('aria-activedescendant')).toBe(
      column('Hour').querySelector('[aria-selected=true]')!.id,
    );
  });

  it('scrolls each column so the selected option is in the middle row', async () => {
    await create('09:25');

    // Rows are 36px; the padding above the first option puts index * 36 in the middle.
    expect(column('Hour').scrollTop).toBe(8 * 36);
    expect(column('Minute').scrollTop).toBe(25 * 36);
  });

  it('has no AM/PM column on a 24-hour clock', async () => {
    await create('21:05', 24);

    expect(selected('Hour')).toBe('21');
    expect(el.querySelector('[aria-label="AM or PM"]')).toBeNull();
  });

  it('picks an option when it is clicked', async () => {
    await create('09:25');

    (column('Hour').querySelectorAll('[role=option]')[7] as HTMLElement).click(); // 8
    (column('Minute').querySelectorAll('[role=option]')[20] as HTMLElement).click(); // 20

    expect(changes).toEqual(['08:25', '08:20']);
  });

  it('moves with the arrow, page, Home and End keys', async () => {
    await create('09:25');

    key(column('Hour'), 'ArrowUp');
    key(column('Minute'), 'PageDown');
    key(column('AM or PM'), 'End');
    key(column('Minute'), 'Home');

    expect(changes).toEqual(['08:25', '08:30', '20:30', '20:00']);
  });

  it('closes on Enter without submitting the form around it', async () => {
    await create();

    const event = key(column('Minute'), 'Enter');

    expect(event.defaultPrevented).toBe(true);
    expect(closed).toBe(1);
  });

  it('restores the starting value on Escape and closes only itself', async () => {
    await create('09:25');
    key(column('Hour'), 'ArrowUp');

    const event = key(column('Hour'), 'Escape');

    expect(changes).toEqual(['08:25', '09:25']);
    expect(closed).toBe(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('selects the option in the middle row once scrolling stops', async () => {
    await create('09:25');
    const minutes = column('Minute');

    minutes.scrollTop = 40 * 36;
    minutes.dispatchEvent(new Event('scroll'));
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(changes).toEqual(['09:40']);
  });

  it('closes on a click outside, but not on a click inside', async () => {
    await create();

    column('Hour').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(closed).toBe(0);

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(closed).toBe(1);
  });
});
