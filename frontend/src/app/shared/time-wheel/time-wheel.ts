/** Pure helpers for the time wheel: splitting "HH:mm" into wheel positions and back. */

export type HourCycle = 12 | 24;

/** One option on a wheel. `value` is what gets stored; `label` is what is shown. */
export interface WheelOption {
  value: number;
  label: string;
}

/** The wheel columns for a clock: hours, minutes and (12-hour only) AM/PM. */
export interface WheelColumns {
  hours: WheelOption[];
  minutes: WheelOption[];
  periods: WheelOption[];
}

/** 12 or 24, from the browser's locale ("9:25 AM" vs "09:25"). */
export function localeHourCycle(locale?: string): HourCycle {
  const cycle = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
  return cycle === 'h11' || cycle === 'h12' ? 12 : 24;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function wheelColumns(cycle: HourCycle): WheelColumns {
  const hours =
    cycle === 12
      ? Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: String(i + 1) })) // 1..12
      : Array.from({ length: 24 }, (_, i) => ({ value: i, label: pad(i) })); // 00..23
  return {
    hours,
    minutes: Array.from({ length: 60 }, (_, i) => ({ value: i, label: pad(i) })),
    periods:
      cycle === 12
        ? [
            { value: 0, label: 'AM' },
            { value: 1, label: 'PM' },
          ]
        : [],
  };
}

/** Wheel positions for a time. */
export interface WheelSelection {
  hour: number; // 1..12 or 0..23, matching the hours column
  minute: number; // 0..59
  period: number; // 0 = AM, 1 = PM (ignored for 24-hour)
}

/** "HH:mm" (or "HH:mm:ss") to wheel positions. */
export function parseTime(value: string, cycle: HourCycle): WheelSelection {
  const [h, m] = value.split(':').map(Number);
  const hour24 = Number.isFinite(h) ? Math.min(Math.max(h, 0), 23) : 0;
  const minute = Number.isFinite(m) ? Math.min(Math.max(m, 0), 59) : 0;
  if (cycle === 24) {
    return { hour: hour24, minute, period: 0 };
  }
  return { hour: hour24 % 12 === 0 ? 12 : hour24 % 12, minute, period: hour24 >= 12 ? 1 : 0 };
}

/** Wheel positions to "HH:mm". */
export function formatTime(selection: WheelSelection, cycle: HourCycle): string {
  const hour24 = cycle === 24 ? selection.hour : (selection.hour % 12) + (selection.period === 1 ? 12 : 0);
  return `${pad(hour24)}:${pad(selection.minute)}`;
}
