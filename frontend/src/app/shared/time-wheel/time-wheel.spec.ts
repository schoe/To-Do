import { formatTime, parseTime, wheelColumns } from './time-wheel';

describe('time-wheel helpers', () => {
  it('builds 12-hour columns with AM/PM', () => {
    const columns = wheelColumns(12);

    expect(columns.hours.map((h) => h.label)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    expect(columns.minutes).toHaveLength(60);
    expect(columns.minutes[5].label).toBe('05');
    expect(columns.periods.map((p) => p.label)).toEqual(['AM', 'PM']);
  });

  it('builds 24-hour columns without AM/PM', () => {
    const columns = wheelColumns(24);

    expect(columns.hours[0].label).toBe('00');
    expect(columns.hours).toHaveLength(24);
    expect(columns.periods).toEqual([]);
  });

  it.each([
    ['00:05', { hour: 12, minute: 5, period: 0 }],
    ['09:25', { hour: 9, minute: 25, period: 0 }],
    ['12:00', { hour: 12, minute: 0, period: 1 }],
    ['23:59:00', { hour: 11, minute: 59, period: 1 }],
  ])('parses %s on a 12-hour clock', (value, expected) => {
    expect(parseTime(value, 12)).toEqual(expected);
  });

  it('parses on a 24-hour clock and falls back to midnight for an empty value', () => {
    expect(parseTime('21:07', 24)).toEqual({ hour: 21, minute: 7, period: 0 });
    expect(parseTime('', 24)).toEqual({ hour: 0, minute: 0, period: 0 });
  });

  it('formats back to HH:mm', () => {
    expect(formatTime({ hour: 12, minute: 5, period: 0 }, 12)).toBe('00:05');
    expect(formatTime({ hour: 8, minute: 20, period: 0 }, 12)).toBe('08:20');
    expect(formatTime({ hour: 12, minute: 30, period: 1 }, 12)).toBe('12:30');
    expect(formatTime({ hour: 7, minute: 0, period: 1 }, 12)).toBe('19:00');
    expect(formatTime({ hour: 19, minute: 0, period: 0 }, 24)).toBe('19:00');
  });
});
