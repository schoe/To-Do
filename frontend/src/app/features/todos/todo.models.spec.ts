import { parseTodoFilter } from './todo.models';

describe('parseTodoFilter', () => {
  it('accepts the five filters', () => {
    expect(parseTodoFilter('today')).toBe('today');
    expect(parseTodoFilter('scheduled')).toBe('scheduled');
    expect(parseTodoFilter('all')).toBe('all');
    expect(parseTodoFilter('overdue')).toBe('overdue');
    expect(parseTodoFilter('completed')).toBe('completed');
  });

  it('falls back to today for missing or unknown values', () => {
    expect(parseTodoFilter(undefined)).toBe('today');
    expect(parseTodoFilter(null)).toBe('today');
    expect(parseTodoFilter('someday')).toBe('today');
  });
});
