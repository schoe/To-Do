/**
 * Date helpers for tasks. Due dates are calendar dates ("2026-11-27") and due times are
 * local wall-clock times ("16:50" or "16:50:00"); they are compared in the browser's local time.
 */

/** "2026-11-27" for the given date in local time. */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses "2026-11-27" as local midnight. */
export function parseIsoDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Minutes added to "now" for a new task's default due time. */
export const DEFAULT_DUE_MINUTES_AHEAD = 5;

/**
 * Default due date and time for a new task: now plus 5 minutes, in local time ("2026-11-28", "14:35").
 * Near midnight the date moves to tomorrow with the time, so the default is never already overdue.
 */
export function defaultDue(now: Date): { dueDate: string; dueTime: string } {
  const due = new Date(now.getTime() + DEFAULT_DUE_MINUTES_AHEAD * 60_000);
  const hours = String(due.getHours()).padStart(2, '0');
  const minutes = String(due.getMinutes()).padStart(2, '0');
  return { dueDate: toIsoDate(due), dueTime: `${hours}:${minutes}` };
}

/** "HH:mm" from "HH:mm" or "HH:mm:ss". */
export function toInputTime(value: string | null): string {
  return value ? value.slice(0, 5) : '';
}

function daysBetween(from: Date, to: Date): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

/** "Today", "Yesterday", "Tomorrow", or a short date such as "Mon, Dec 1". */
export function dueDateLabel(dueDate: string, now: Date, locale?: string): string {
  const date = parseIsoDate(dueDate);
  switch (daysBetween(now, date)) {
    case 0:
      return 'Today';
    case -1:
      return 'Yesterday';
    case 1:
      return 'Tomorrow';
    default:
      return date.toLocaleDateString(locale, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
      });
  }
}

/** "4:50 PM" (format depends on locale). */
export function formatTime(time: string, locale?: string): string {
  const [h, m] = time.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
}

/** "Today, 4:50 PM" / "Mon, Dec 1, 9:05 AM" for a moment in time (ISO instant), in local time. */
export function completedLabel(completedAt: string, now: Date, locale?: string): string {
  const date = new Date(completedAt);
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return `${dueDateLabel(toIsoDate(date), now, locale)}, ${formatTime(time, locale)}`;
}

/** Same rule as the backend: open AND (dueDate < today OR (dueDate = today AND dueTime < now)). */
export function isOverdue(
  todo: { completed: boolean; dueDate: string | null; dueTime: string | null },
  now: Date,
): boolean {
  if (todo.completed || !todo.dueDate) {
    return false;
  }
  const today = toIsoDate(now);
  if (todo.dueDate < today) {
    return true;
  }
  if (todo.dueDate === today && todo.dueTime) {
    const pad = (n: number) => String(n).padStart(2, '0');
    const current = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const due = todo.dueTime.length === 5 ? `${todo.dueTime}:00` : todo.dueTime.slice(0, 8);
    return due < current;
  }
  return false;
}
