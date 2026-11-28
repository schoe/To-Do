import {
  completedLabel,
  defaultDue,
  dueDateLabel,
  formatTime,
  isOverdue,
  parseIsoDate,
  toInputTime,
  toIsoDate,
} from './todo-dates';

describe('todo-dates', () => {
  // Friday 27 Nov 2026, 14:30:15 local time
  const now = new Date(2026, 10, 27, 14, 30, 15);

  it('converts between Date and ISO date strings in local time', () => {
    expect(toIsoDate(now)).toBe('2026-11-27');
    expect(parseIsoDate('2026-01-05')).toEqual(new Date(2026, 0, 5));
  });

  it('trims seconds for time inputs', () => {
    expect(toInputTime('18:00:00')).toBe('18:00');
    expect(toInputTime('18:00')).toBe('18:00');
    expect(toInputTime(null)).toBe('');
  });

  it('labels nearby dates as words', () => {
    expect(dueDateLabel('2026-11-27', now)).toBe('Today');
    expect(dueDateLabel('2026-11-26', now)).toBe('Yesterday');
    expect(dueDateLabel('2026-11-28', now)).toBe('Tomorrow');
  });

  it('formats other dates, adding the year only when it differs', () => {
    expect(dueDateLabel('2026-12-01', now, 'en-US')).toBe('Tue, Dec 1');
    expect(dueDateLabel('2027-01-04', now, 'en-US')).toBe('Mon, Jan 4, 2027');
  });

  it('formats times', () => {
    expect(formatTime('16:50:00', 'en-US')).toBe('4:50 PM');
    expect(formatTime('09:05', 'en-US')).toBe('9:05 AM');
  });

  it('labels when a task was completed, in local time', () => {
    const earlierToday = new Date(2026, 10, 27, 9, 5).toISOString();
    const yesterday = new Date(2026, 10, 26, 16, 50).toISOString();

    expect(completedLabel(earlierToday, now, 'en-US')).toBe('Today, 9:05 AM');
    expect(completedLabel(yesterday, now, 'en-US')).toBe('Yesterday, 4:50 PM');
  });

  describe('defaultDue', () => {
    it('is today, 5 minutes from now', () => {
      expect(defaultDue(new Date(2026, 10, 28, 14, 30, 45))).toEqual({ dueDate: '2026-11-28', dueTime: '14:35' });
    });

    it('rolls over the hour', () => {
      expect(defaultDue(new Date(2026, 10, 28, 9, 58))).toEqual({ dueDate: '2026-11-28', dueTime: '10:03' });
    });

    it('moves to tomorrow near midnight, so it is never already overdue', () => {
      expect(defaultDue(new Date(2026, 10, 28, 23, 57))).toEqual({ dueDate: '2026-11-29', dueTime: '00:02' });
    });
  });

  describe('isOverdue', () => {
    const open = (dueDate: string | null, dueTime: string | null = null) => ({ completed: false, dueDate, dueTime });

    it('is true for a past date', () => {
      expect(isOverdue(open('2026-11-26'), now)).toBe(true);
    });

    it('is true for today with a passed time', () => {
      expect(isOverdue(open('2026-11-27', '14:30:00'), now)).toBe(true);
      expect(isOverdue(open('2026-11-27', '09:00'), now)).toBe(true);
    });

    it('is false for today with a later time or no time', () => {
      expect(isOverdue(open('2026-11-27', '14:31'), now)).toBe(false);
      expect(isOverdue(open('2026-11-27'), now)).toBe(false);
    });

    it('is false for future dates, no date, or completed tasks', () => {
      expect(isOverdue(open('2026-11-28'), now)).toBe(false);
      expect(isOverdue(open(null), now)).toBe(false);
      expect(isOverdue({ completed: true, dueDate: '2026-11-01', dueTime: null }, now)).toBe(false);
    });
  });
});
