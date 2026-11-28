import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { SummaryResponse } from '../todo.models';
import { PULSE_MS, SummaryTilesComponent } from './summary-tiles.component';

const base: SummaryResponse = { today: 1, scheduled: 0, all: 2, overdue: 1, completed: 3 };

describe('SummaryTilesComponent', () => {
  let fixture: ComponentFixture<SummaryTilesComponent>;
  let el: HTMLElement;

  function show(summary: SummaryResponse | undefined): void {
    fixture.componentRef.setInput('summary', summary);
    fixture.detectChanges();
  }

  const pulsing = () =>
    Array.from(el.querySelectorAll('.tile--pulse')).map((tile) => tile.getAttribute('aria-label')?.split(':')[0]);

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SummaryTilesComponent] });
    fixture = TestBed.createComponent(SummaryTilesComponent);
    el = fixture.nativeElement;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(() => vi.useRealTimers());

  it('shows the counts, and "–" while loading', () => {
    show(undefined);
    expect(el.querySelector('.tile--today .tile__count')?.textContent).toBe('–');

    show(base);
    expect(el.querySelector('.tile--today .tile__count')?.textContent).toBe('1');
    expect(el.querySelector('.tile--completed .tile__count')?.textContent).toBe('3');
  });

  it('does not pulse on the first load', () => {
    show(base);

    expect(pulsing()).toEqual([]);
  });

  it('pulses the tiles whose count went up, for 1s', () => {
    show(base);

    show({ ...base, today: 2, all: 3 });
    expect(pulsing()).toEqual(['Today', 'All']);

    vi.advanceTimersByTime(PULSE_MS);
    fixture.detectChanges();
    expect(pulsing()).toEqual([]);
  });

  it('pulses Scheduled, Overdue and Completed too', () => {
    show(base);

    show({ ...base, scheduled: 1, overdue: 2, completed: 4 });

    expect(pulsing()).toEqual(['Scheduled', 'Overdue', 'Completed']);
  });

  it('does not pulse when a count goes down', () => {
    show(base);

    show({ ...base, today: 0, all: 1 });

    expect(pulsing()).toEqual([]);
  });

  it('compares with the last counts across a reload in between', () => {
    show(base);
    show(undefined); // reloading

    show({ ...base, completed: 4 });

    expect(pulsing()).toEqual(['Completed']);
  });
});
