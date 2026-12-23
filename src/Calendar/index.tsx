import * as React from 'react';
import { cx, useControlled } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { addDays, addMonths, formatDate, isoWeekNumber, isSameDay, monthGrid } from '../internal/date';
import { ChevronLeft, ChevronRight } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import type { Locale } from '../internal/i18n';

export interface MonthViewProps {
  /** Month being shown. */
  month: Date;
  /** First day of the week, 0 (Sunday) to 6. */
  weekStart?: number;
  /** Weeks start on Monday, numbered by ISO 8601. */
  isoWeek?: boolean;
  /** Says whether a day is selected. */
  isSelected?: (date: Date) => boolean;
  /** Says whether a day falls inside the chosen range. */
  inRange?: (date: Date) => boolean;
  /** Says whether a day cannot be chosen. */
  disabled?: (date: Date) => boolean;
  /** Extra content under a day number. */
  renderCell?: (date: Date) => React.ReactNode;
  /** Extra CSS class for a day. */
  cellClassName?: (date: Date) => string | undefined;
  /** Called when a day is clicked. */
  onSelect: (date: Date, event: React.SyntheticEvent) => void;
  /** Called when the pointer is over a day. */
  onHover?: (date: Date) => void;
  /** Called when the keyboard moves to another month. */
  onMonthChange: (date: Date) => void;
  /** Texts and date names. */
  locale: Locale;
}

/** Month grid with header and keyboard navigation, shared with the date pickers. */
export function MonthView({ month, weekStart = 0, isoWeek, isSelected, inRange, disabled, renderCell, cellClassName, onSelect, onHover, onMonthChange, locale }: MonthViewProps) {
  const first = isoWeek ? 1 : weekStart;
  const days = monthGrid(month, first);
  const table = React.useRef<HTMLTableElement>(null);
  const [focus, setFocus] = React.useState<Date | null>(null);
  const selected = days.find(d => d.getMonth() === month.getMonth() && isSelected?.(d));
  const tabbable = focus && focus.getMonth() === month.getMonth() ? focus : selected ?? days.find(d => d.getMonth() === month.getMonth())!;
  React.useEffect(() => {
    if (focus) table.current?.querySelector<HTMLButtonElement>(`[data-date="${formatDate(focus, 'yyyy-MM-dd')}"]`)?.focus();
  }, [focus]);
  const move = (event: React.KeyboardEvent, date: Date) => {
    const step: Record<string, () => Date> = {
      ArrowLeft: () => addDays(date, -1), ArrowRight: () => addDays(date, 1), ArrowUp: () => addDays(date, -7), ArrowDown: () => addDays(date, 7),
      PageUp: () => addMonths(date, -1), PageDown: () => addMonths(date, 1),
    };
    if (!step[event.key]) return;
    event.preventDefault();
    const next = step[event.key]();
    if (next.getMonth() !== month.getMonth()) onMonthChange(next);
    setFocus(next);
  };
  return (
    <div className="pg-month">
      <div className="pg-month-header">
        <button type="button" className="pg-close" aria-label={locale.previous} onClick={() => onMonthChange(addMonths(month, -1))}><ChevronLeft /></button>
        <span className="pg-month-title" aria-live="polite">{locale.months[month.getMonth()]} {month.getFullYear()}</span>
        <button type="button" className="pg-close" aria-label={locale.next} onClick={() => onMonthChange(addMonths(month, 1))}><ChevronRight /></button>
      </div>
      <table ref={table} role="grid">
        <thead><tr>{isoWeek && <th />}{Array.from({ length: 7 }, (_, i) => <th key={i} scope="col">{locale.weekdays[(i + first) % 7]}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: 6 }, (_, w) => (
            <tr key={w}>
              {isoWeek && <th scope="row">{isoWeekNumber(days[w * 7])}</th>}
              {days.slice(w * 7, w * 7 + 7).map(date => (
                <td key={date.getTime()} aria-selected={isSelected?.(date) || undefined}
                  className={cx({ 'pg-outside': date.getMonth() !== month.getMonth(), 'pg-today': isSameDay(date, new Date()), 'pg-selected': isSelected?.(date), 'pg-in-range': inRange?.(date) }, cellClassName?.(date))}>
                  <button type="button" data-date={formatDate(date, 'yyyy-MM-dd')} aria-label={date.toDateString()}
                    tabIndex={isSameDay(date, tabbable) ? 0 : -1} disabled={disabled?.(date)}
                    onClick={e => onSelect(date, e)} onMouseEnter={() => onHover?.(date)} onKeyDown={e => move(e, date)}>
                    <span>{date.getDate()}</span>{renderCell?.(date)}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface CalendarProps extends BaseProps<HTMLDivElement, 'onChange' | 'onSelect' | 'defaultValue'> {
  /** The selected date. */
  value?: Date;
  /** Initial date when uncontrolled. */ defaultValue?: Date;
  /** Weeks start on Monday, numbered by ISO 8601. */
  isoWeek?: boolean;
  /** First day of the week, 0 (Sunday) to 6. */ weekStart?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Smaller day cells. */
  compact?: boolean;
  /** Draws lines between days. */ bordered?: boolean;
  /** Texts and date names. */
  locale?: Partial<Locale>;
  /** Called when a date is chosen. */
  onChange?: (date: Date) => void;
  /** Called when another month is shown. */
  onMonthChange?: (date: Date) => void;
  /** Called when a day is clicked. */
  onSelect?: (date: Date, event: React.SyntheticEvent) => void;
  /** Extra content under a day number. */
  renderCell?: (date: Date) => React.ReactNode;
  /** Extra CSS class for a day. */
  cellClassName?: (date: Date) => string | undefined;
}
export const Calendar = React.forwardRef<HTMLDivElement, CalendarProps>(function Calendar(
  { as: As = 'div', classPrefix, className, value, defaultValue, isoWeek, weekStart, compact, bordered, locale: override, onChange, onMonthChange, onSelect, renderCell, cellClassName, ...rest }, ref,
) {
  const { locale } = useCustom();
  const [date, setDate] = useControlled(value, defaultValue ?? new Date());
  const [month, setMonth] = React.useState(date);
  React.useEffect(() => setMonth(date), [date.getTime()]);
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-calendar', { 'pg-compact': compact, 'pg-bordered': bordered }, className)}>
      <MonthView month={month} isoWeek={isoWeek} weekStart={weekStart} locale={{ ...locale, ...override }} renderCell={renderCell} cellClassName={cellClassName}
        isSelected={d => isSameDay(d, date)}
        onSelect={(d, e) => { setDate(d); setMonth(d); onSelect?.(d, e); onChange?.(d); }}
        onMonthChange={d => { setMonth(d); onMonthChange?.(d); }} />
    </As>
  );
});
