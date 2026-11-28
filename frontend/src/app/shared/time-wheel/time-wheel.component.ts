import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  viewChildren,
} from '@angular/core';

import {
  HourCycle,
  WheelOption,
  WheelSelection,
  formatTime,
  localeHourCycle,
  parseTime,
  wheelColumns,
} from './time-wheel';

/** Height of one row in px; must match `--row` in the stylesheet. */
const ROW = 36;

type ColumnKey = keyof WheelSelection;

interface Column {
  key: ColumnKey;
  label: string;
  options: WheelOption[];
}

let nextId = 0;

/**
 * iOS-style time wheel: hour, minute and (12-hour clocks) AM/PM columns that scroll and snap, with the
 * selected value in the highlighted middle row and the values before and after it above and below.
 *
 * Dumb component: shows `value` ("HH:mm") and emits `valueChange` as the wheels move. `closed` fires on
 * Done, Enter, Escape (which first restores the value it opened with) or a click outside it and `anchor`.
 *
 * Keyboard: Tab between columns; Arrow Up/Down, Page Up/Down (5 steps), Home and End move a column.
 */
@Component({
  selector: 'app-time-wheel',
  templateUrl: './time-wheel.component.html',
  styleUrl: './time-wheel.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown.escape)': 'cancel($event)',
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
  },
})
export class TimeWheelComponent implements OnInit {
  readonly value = input.required<string>();
  /** 12 or 24 hours; defaults to the browser's locale. */
  readonly hourCycle = input<HourCycle>(localeHourCycle());
  /** The field that opened the wheel: clicks on it don't count as "outside". */
  readonly anchor = input<HTMLElement | null>(null);

  readonly valueChange = output<string>();
  readonly closed = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly columnRefs = viewChildren<ElementRef<HTMLElement>>('column');
  protected readonly idPrefix = `time-wheel-${nextId++}`;

  private initialValue = '';
  private firstScroll = true;
  private readonly settleTimers = new Map<ColumnKey, ReturnType<typeof setTimeout>>();

  protected readonly columns = computed<Column[]>(() => {
    const { hours, minutes, periods } = wheelColumns(this.hourCycle());
    const columns: Column[] = [
      { key: 'hour', label: 'Hour', options: hours },
      { key: 'minute', label: 'Minute', options: minutes },
    ];
    if (periods.length) {
      columns.push({ key: 'period', label: 'AM or PM', options: periods });
    }
    return columns;
  });

  protected readonly selection = computed(() => parseTime(this.value(), this.hourCycle()));

  constructor() {
    // Keep each column scrolled so its selected option sits in the middle row. Runs after the first
    // render (instantly) and whenever the value changes (smoothly, unless the user prefers less motion).
    afterRenderEffect(() => {
      const columns = this.columns();
      const refs = this.columnRefs();
      const behavior: ScrollBehavior = this.firstScroll || prefersReducedMotion() ? 'instant' : 'smooth';
      columns.forEach((column, i) => {
        const el = refs[i]?.nativeElement;
        if (!el) {
          return;
        }
        const top = this.selectedIndex(column) * ROW;
        if (Math.abs(el.scrollTop - top) > 1) {
          if (typeof el.scrollTo === 'function') {
            el.scrollTo({ top, behavior });
          } else {
            el.scrollTop = top;
          }
        }
      });
      this.firstScroll = false;
    });
  }

  ngOnInit(): void {
    this.initialValue = this.value();
  }

  protected selectedIndex(column: Column): number {
    const current = this.selection()[column.key];
    return Math.max(
      0,
      column.options.findIndex((o) => o.value === current),
    );
  }

  protected optionId(column: Column, index: number): string {
    return `${this.idPrefix}-${column.key}-${index}`;
  }

  /** Picks an option by index (click, keys, or where scrolling stopped). */
  protected select(column: Column, index: number): void {
    const option = column.options[Math.min(Math.max(index, 0), column.options.length - 1)];
    const next = formatTime({ ...this.selection(), [column.key]: option.value }, this.hourCycle());
    if (next !== this.value()) {
      this.valueChange.emit(next);
    }
  }

  /** While a column scrolls, wait until it stops, then select the option in the middle row. */
  protected onScroll(column: Column, el: HTMLElement): void {
    clearTimeout(this.settleTimers.get(column.key));
    this.settleTimers.set(
      column.key,
      setTimeout(() => this.select(column, Math.round(el.scrollTop / ROW)), 120),
    );
  }

  protected onKeydown(event: KeyboardEvent, column: Column): void {
    const index = this.selectedIndex(column);
    const last = column.options.length - 1;
    const moves: Record<string, number> = {
      ArrowUp: index - 1,
      ArrowDown: index + 1,
      PageUp: index - 5,
      PageDown: index + 5,
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      this.select(column, moves[event.key]);
    } else if (event.key === 'Enter') {
      event.preventDefault(); // don't submit the surrounding form
      this.closed.emit();
    }
  }

  /** Escape closes only the wheel (not the dialog around it) and restores the value it opened with. */
  protected cancel(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.value() !== this.initialValue) {
      this.valueChange.emit(this.initialValue);
    }
    this.closed.emit();
  }

  protected onDocumentPointerDown(event: PointerEvent): void {
    const target = event.target as Node | null;
    if (target && !this.host.contains(target) && !this.anchor()?.contains(target)) {
      this.closed.emit();
    }
  }
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
