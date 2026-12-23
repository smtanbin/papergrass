import * as React from 'react';
import { cx, useControlled, mergeRefs } from '../internal/utils';
import { addDays, addMonths, daysInMonth, formatDate, isSameDay, parseDate, startOfDay, TOKENS } from '../internal/date';
import { CalendarIcon, ChevronLeft, ChevronRight, ClockIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { MonthView } from '../Calendar';
import { Button } from '../Button';
import { PickerBaseProps, PickerHandle, PickerShell } from '../Picker/shell';

/* DateInput */
export interface DateInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size'> {
  /** Current value. */
  value?: Date | null;
  /** Initial value when uncontrolled. */ defaultValue?: Date | null;
  /** Pattern of the text, e.g. "yyyy-MM-dd". */
  format?: string;
  /** Control size. */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Shows the value as plain text. */
  plaintext?: boolean;
  /** Called with the new value. */
  onChange?: (value: Date | null, event: React.SyntheticEvent) => void;
}
/** Text entry for a date in `format`. Emits once the text is a real date. */
export const DateInput = React.forwardRef<HTMLInputElement, DateInputProps>(function DateInput(
  { value, defaultValue = null, format: f, size = 'md', plaintext, placeholder, readOnly, className, onChange, onBlur, onKeyDown, ...rest }, ref,
) {
  const { locale, formatDate: custom } = useCustom();
  const format = f ?? 'yyyy-MM-dd';
  const [date, setDate] = useControlled(value, defaultValue);
  const [draft, setDraft] = React.useState<string | null>(null);
  const text = date ? (custom ? custom(date, format) : formatDate(date, format, locale)) : '';
  const commit = (d: Date | null, e: React.SyntheticEvent) => { if (d?.getTime() !== date?.getTime()) { setDate(d); onChange?.(d, e); } };
  if (plaintext) return <span className="pg-plaintext">{text || '-'}</span>;
  return <input {...rest} ref={ref} readOnly={readOnly} placeholder={placeholder ?? format} className={cx('pg-input', `pg-size-${size}`, className)}
    value={draft ?? text} aria-invalid={draft !== null && draft !== '' && !parseDate(draft, format, locale) ? true : rest['aria-invalid']}
    onChange={e => { if (readOnly) return; const t = e.target.value; setDraft(t); const d = parseDate(t, format, locale); if (d || !t) commit(d, e); }}
    onKeyDown={e => {
      onKeyDown?.(e);
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && date && !readOnly) {
        e.preventDefault();
        // Step the part of the date under the caret.
        const input = e.currentTarget;
        const caret = input.selectionStart ?? 0;
        const token = Array.from(format.matchAll(TOKENS)).find(m => caret >= m.index && caret <= m.index + m[0].length)?.[0] ?? 'dd';
        const n = e.key === 'ArrowUp' ? 1 : -1;
        const next = token[0] === 'y' ? addMonths(date, n * 12) : token[0] === 'M' ? addMonths(date, n) : new Date(date);
        if (token[0] === 'd') next.setDate(next.getDate() + n);
        else if (token[0] === 'H' || token[0] === 'h') next.setHours(next.getHours() + n);
        else if (token === 'mm') next.setMinutes(next.getMinutes() + n);
        else if (token === 'ss') next.setSeconds(next.getSeconds() + n);
        setDraft(null); commit(next, e);
        requestAnimationFrame(() => input.setSelectionRange(caret, caret));
      }
    }}
    onBlur={e => { setDraft(null); onBlur?.(e); }} />;
});

export type DateRange = [Date, Date];
export interface DateRangeInputProps extends Omit<DateInputProps, 'value' | 'defaultValue' | 'onChange' | 'placeholder'> {
  /** Current value. */
  value?: DateRange | null;
  /** Initial value when uncontrolled. */ defaultValue?: DateRange | null;
  /** Text between the two dates. */
  character?: string;
  /** Text shown while empty. */
  placeholder?: string;
  /** Called with the new value. */
  onChange?: (value: DateRange | null, event: React.SyntheticEvent) => void;
}
export const DateRangeInput = React.forwardRef<HTMLDivElement, DateRangeInputProps>(function DateRangeInput(
  { value, defaultValue = null, character = ' ~ ', className, onChange, placeholder, ...rest }, ref,
) {
  const [range, setRange] = useControlled(value, defaultValue);
  const [part, setPart] = React.useState<[Date | null, Date | null]>([range?.[0] ?? null, range?.[1] ?? null]);
  React.useEffect(() => { if (value !== undefined) setPart([value?.[0] ?? null, value?.[1] ?? null]); }, [value?.[0]?.getTime(), value?.[1]?.getTime(), value === null]);
  const set = (i: 0 | 1) => (d: Date | null, e: React.SyntheticEvent) => {
    const next: [Date | null, Date | null] = [...part];
    next[i] = d; setPart(next);
    const complete = next[0] && next[1] && next[0] <= next[1] ? (next as DateRange) : null;
    if (complete || (!next[0] && !next[1])) { setRange(complete); onChange?.(complete, e); }
  };
  return (
    <div ref={ref} role="group" className={cx('pg-input-group pg-inside', className)} {...{ 'data-range': '' }}>
      <DateInput {...rest} placeholder={placeholder} aria-label="Start date" value={part[0]} onChange={set(0)} />
      <span className="pg-addon">{character}</span>
      <DateInput {...rest} placeholder={placeholder} aria-label="End date" value={part[1]} onChange={set(1)} />
    </div>
  );
});

/* Time columns */
interface TimeRules {
  /** Says which hours cannot be picked. */
  shouldDisableHour?: (hour: number, date: Date) => boolean;
  /** Says which minutes cannot be picked. */
  shouldDisableMinute?: (minute: number, date: Date) => boolean;
  /** Says which seconds cannot be picked. */
  shouldDisableSecond?: (second: number, date: Date) => boolean;
  /** Says which hours are not listed. */
  hideHours?: (hour: number, date: Date) => boolean;
  /** Says which minutes are not listed. */
  hideMinutes?: (minute: number, date: Date) => boolean;
  /** Says which seconds are not listed. */
  hideSeconds?: (second: number, date: Date) => boolean;
}
export function TimeColumns({ date, format, showMeridiem, onChange, ...rules }: TimeRules & {
  /** Date being edited. */ date: Date;
  /** Date pattern; it also decides which columns show. */ format: string;
  /** 12-hour clock with AM and PM. */ showMeridiem?: boolean;
  /** Called with the new value. */ onChange: (d: Date, e: React.SyntheticEvent) => void }) {
  const { locale } = useCustom();
  const twelve = showMeridiem || /h|aa/.test(format);
  const column = (label: string, values: number[], current: number, apply: (d: Date, v: number) => void, hide?: (v: number, d: Date) => boolean, off?: (v: number, d: Date) => boolean, show = (v: number) => String(v).padStart(2, '0')) => (
    <ul role="listbox" aria-label={label} className="pg-time-column">
      {values.filter(v => !hide?.(v, date)).map(v => (
        <li key={v} role="option" aria-selected={v === current}>
          <button type="button" disabled={off?.(v, date)} ref={el => { if (el && v === current) el.scrollIntoView?.({ block: 'nearest' }); }}
            onClick={e => { const next = new Date(date); apply(next, v); onChange(next, e); }}>{show(v)}</button>
        </li>
      ))}
    </ul>
  );
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  const pm = date.getHours() >= 12;
  return (
    <div className="pg-time">
      {/H|h/.test(format) && column(locale.hours, twelve ? range(12).map(h => h + (pm ? 12 : 0)) : range(24), date.getHours(), (d, v) => d.setHours(v), rules.hideHours, rules.shouldDisableHour,
        v => String(twelve ? v % 12 || 12 : v).padStart(2, '0'))}
      {format.includes('mm') && column(locale.minutes, range(60), date.getMinutes(), (d, v) => d.setMinutes(v), rules.hideMinutes, rules.shouldDisableMinute)}
      {format.includes('ss') && column(locale.seconds, range(60), date.getSeconds(), (d, v) => d.setSeconds(v), rules.hideSeconds, rules.shouldDisableSecond)}
      {twelve && column('AM / PM', [0, 1], pm ? 1 : 0, (d, v) => d.setHours((d.getHours() % 12) + v * 12), undefined, undefined, v => (v ? 'PM' : 'AM'))}
    </div>
  );
}

/* Month grid used when the format has no day. */
function Months({ month, limitStartYear = 100, limitEndYear = 100, selected, disabled, onPick, onYear }: {
  /** Month being shown. */ month: Date;
  /** Earliest year offered, counted back from now. */ limitStartYear?: number;
  /** Latest year offered, counted forward from now. */ limitEndYear?: number;
  /** Chosen date. */
  selected: Date | null;
  /** Blocks input. */ disabled?: (d: Date) => boolean;
  /** Called when a value is picked. */ onPick: (d: Date, e: React.SyntheticEvent) => void;
  /** Called when the year is changed. */ onYear: (d: Date) => void }) {
  const { locale } = useCustom();
  const year = month.getFullYear(), now = new Date().getFullYear();
  return (
    <div className="pg-months">
      <div className="pg-month-header">
        <button type="button" className="pg-close" aria-label={locale.previous} disabled={year <= now - limitStartYear} onClick={() => onYear(addMonths(month, -12))}><ChevronLeft /></button>
        <span className="pg-month-title">{year}</span>
        <button type="button" className="pg-close" aria-label={locale.next} disabled={year >= now + limitEndYear} onClick={() => onYear(addMonths(month, 12))}><ChevronRight /></button>
      </div>
      <div className="pg-months-grid">
        {locale.months.map((name, i) => {
          const d = new Date(year, i, 1);
          return <button key={name} type="button" aria-pressed={selected?.getFullYear() === year && selected.getMonth() === i} disabled={disabled?.(d)} onClick={e => onPick(d, e)}>{name}</button>;
        })}
      </div>
    </div>
  );
}

export interface Shortcut<V> {
  /** Text of the shortcut. */ label: React.ReactNode;
  /** Current value. */ value: V | ((current: V | null) => V);
  /** Picking it also closes the popup. */ closeOverlay?: boolean;
  /** Accepted for React Suite compatibility; has no effect. */ placement?: 'bottom' | 'left' }
function Shortcuts<V>({ items, current, onPick }: {
  /** The shortcuts. */ items: Shortcut<V>[];
  /** Date the shortcuts work from. */ current: V | null;
  /** Called when a value is picked. */ onPick: (value: V, item: Shortcut<V>, e: React.MouseEvent) => void }) {
  if (!items.length) return null;
  return <div className="pg-shortcuts">{items.map((r, i) => (
    <Button key={i} size="xs" appearance="link" onClick={e => onPick(typeof r.value === 'function' ? (r.value as (c: V | null) => V)(current) : r.value, r, e)}>{r.label}</Button>
  ))}</div>;
}

interface DateCommon extends Omit<PickerBaseProps, 'onClean'>, TimeRules {
  /** Date pattern; it also decides which columns show. */
  format?: string;
  /** Weeks start on Monday, numbered by ISO 8601. */
  isoWeek?: boolean;
  /** First day of the week, 0 (Sunday) to 6. */ weekStart?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Adds a week number column. */
  showWeekNumbers?: boolean;
  /** 12-hour clock with AM and PM. */
  showMeridiem?: boolean;
  /** Same as `showMeridiem`. */ showMeridian?: boolean;
  /** Close and apply on the first click. */
  oneTap?: boolean;
  /** Allow typing in the toggle. */
  editable?: boolean;
  /** Opens when the field is clicked. */
  openOnInputClick?: boolean;
  /** Earliest year offered, counted back from now. */
  limitStartYear?: number;
  /** Latest year offered, counted forward from now. */ limitEndYear?: number;
  /** Extra content under a day number. */
  renderCell?: (date: Date) => React.ReactNode;
  /** Called when the field is cleared. */
  onClean?: (event: React.MouseEvent) => void;
}

export interface DatePickerProps extends DateCommon {
  /** Current value. */
  value?: Date | null;
  /** Initial value when uncontrolled. */ defaultValue?: Date | null;
  /** Month shown first when there is no value. */
  calendarDefaultDate?: Date;
  /** Shortcut buttons for common choices. */
  ranges?: Shortcut<Date>[];
  /** Says which days cannot be picked. */
  shouldDisableDate?: (date: Date) => boolean;
  /** Custom content of the closed field. */
  renderValue?: (value: Date, format: string) => React.ReactNode;
  /** Called with the new value. */
  onChange?: (value: Date | null, event: React.SyntheticEvent) => void;
  /** Called when the calendar moves. */
  onChangeCalendarDate?: (date: Date, event?: React.SyntheticEvent) => void;
  /** Called when an item is picked. */
  onSelect?: (date: Date, event: React.SyntheticEvent) => void;
  /** Called when moving to the next month. */
  onNextMonth?: (date: Date) => void;
  /** Called when moving to the previous month. */ onPrevMonth?: (date: Date) => void;
  /** Called when OK is pressed. */
  onOk?: (date: Date, event: React.SyntheticEvent) => void;
  /** Called when a shortcut is pressed. */
  onShortcutClick?: (range: Shortcut<Date>, event: React.MouseEvent) => void;
}
export const DatePicker = React.forwardRef<PickerHandle, DatePickerProps>(function DatePicker(props, ref) {
  const { value, defaultValue = null, format = 'yyyy-MM-dd', calendarDefaultDate, ranges, shouldDisableDate, renderValue, onChange, onChangeCalendarDate, onSelect, onNextMonth, onPrevMonth, onOk, onShortcutClick, oneTap, editable = true, isoWeek, weekStart, showWeekNumbers, showMeridiem, showMeridian, limitStartYear, limitEndYear, renderCell, disabled, readOnly, locale: override } = props;
  const { locale, formatDate: custom } = useCustom();
  const words = { ...locale, ...override };
  const [date, setDate] = useControlled(value, defaultValue);
  const hasDay = /d/.test(format), hasMonth = /M/.test(format), hasTime = /H|h|mm|ss/.test(format);
  const [draft, setDraft] = React.useState<Date | null>(date);
  const [month, setMonth] = React.useState(date ?? calendarDefaultDate ?? new Date());
  const [view, setView] = React.useState<'date' | 'time'>(hasDay || hasMonth ? 'date' : 'time');
  const show = (d: Date) => (custom ? custom(d, format) : formatDate(d, format, words));
  const commit = (d: Date | null, e: React.SyntheticEvent) => { if (d?.getTime() !== date?.getTime()) { setDate(d); onChange?.(d, e); } };
  const reset = () => { setDraft(date); setMonth(date ?? calendarDefaultDate ?? new Date()); setView(hasDay || hasMonth ? 'date' : 'time'); };
  const goto = (d: Date) => { if (d > month) onNextMonth?.(d); else onPrevMonth?.(d); setMonth(d); onChangeCalendarDate?.(d); };
  const { onChange: _c, onSelect: _s, ...shell } = props;
  const toggle = editable && !disabled && !readOnly && !renderValue
    ? <input className="pg-picker-input" aria-label={typeof props.label === 'string' ? props.label : props['aria-label'] ?? 'Date'} placeholder={typeof props.placeholder === 'string' ? props.placeholder : format}
        key={date?.getTime() ?? 'empty'} defaultValue={date ? show(date) : ''} onClick={e => { if (props.openOnInputClick === false) e.stopPropagation(); }}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } if (e.key === ' ') e.stopPropagation(); }}
        onBlur={e => {
          const t = e.target.value;
          const d = parseDate(t, format, words);
          if (!t) commit(null, e);
          else if (d && !shouldDisableDate?.(d)) commit(d, e);
          else e.target.value = date ? show(date) : '';
        }} />
    : null;
  return (
    <PickerShell {...shell} ref={ref} haspopup="dialog" popupAutoWidth={false} caret={hasDay || hasMonth ? <CalendarIcon /> : <ClockIcon />}
      hasValue={!!date || !!toggle} display={toggle ?? (date && (renderValue ? renderValue(date, format) : show(date)))}
      cleanable={(props.cleanable ?? true) && !!date}
      onOpen={() => { reset(); props.onOpen?.(); }}
      onClear={e => { commit(null, e); setDraft(null); }}
      popup={({ close }) => {
        const pick = (d: Date, e: React.SyntheticEvent) => {
          const next = new Date(d);
          const time = draft ?? date;
          if (time && hasDay) next.setHours(time.getHours(), time.getMinutes(), time.getSeconds());
          setDraft(next); setMonth(next); onSelect?.(next, e);
          if (oneTap) { commit(next, e); close(); }
        };
        return (
          <div role="dialog" aria-label="Choose date" className="pg-date">
            {view === 'time'
              ? <TimeColumns {...props} date={draft ?? startOfDay(new Date())} format={format} showMeridiem={showMeridiem ?? showMeridian} onChange={(d, e) => { setDraft(d); onSelect?.(d, e); }} />
              : hasDay
                ? <MonthView month={month} isoWeek={isoWeek || showWeekNumbers} weekStart={weekStart} locale={words} renderCell={renderCell} disabled={shouldDisableDate}
                    isSelected={d => isSameDay(d, draft)} onSelect={pick} onMonthChange={goto} />
                : <Months month={month} selected={draft} limitStartYear={limitStartYear} limitEndYear={limitEndYear} disabled={shouldDisableDate} onYear={goto} onPick={pick} />}
            {(!oneTap || ranges?.length || (hasTime && (hasDay || hasMonth))) && (
              <div className="pg-date-footer">
                <Shortcuts items={ranges ?? []} current={date} onPick={(d, item, e) => {
                  setDraft(d); setMonth(d); onShortcutClick?.(item, e);
                  if (item.closeOverlay !== false) { commit(d, e); close(); }
                }} />
                {hasTime && (hasDay || hasMonth) && <Button size="xs" appearance="subtle" startIcon={view === 'date' ? <ClockIcon /> : <CalendarIcon />} onClick={() => setView(view === 'date' ? 'time' : 'date')}>{view === 'date' ? formatDate(draft ?? startOfDay(new Date()), 'HH:mm') : words.months[month.getMonth()]}</Button>}
                {!oneTap && <Button size="xs" appearance="primary" disabled={!draft || shouldDisableDate?.(draft)} onClick={e => { commit(draft, e); onOk?.(draft!, e); close(); }}>{words.ok}</Button>}
              </div>
            )}
          </div>
        );
      }} />
  );
});

export interface DateRangePickerProps extends DateCommon {
  /** Current value. */
  value?: DateRange | null;
  /** Initial value when uncontrolled. */ defaultValue?: DateRange | null;
  /** Months shown first when there is no value. */
  defaultCalendarValue?: DateRange;
  /** Text between the two dates. */
  character?: string;
  /** Shortcut buttons for common choices. */
  ranges?: Shortcut<DateRange>[];
  /** Shows one month instead of two. */
  showOneCalendar?: boolean;
  /** Shows the chosen range above the calendar. */ showHeader?: boolean;
  /** Select a whole week or month with one hover. */
  hoverRange?: 'week' | 'month' | ((date: Date) => DateRange);
  /** Says which days cannot be picked. */
  shouldDisableDate?: (date: Date, selected?: Date | null) => boolean;
  /** Custom content of the closed field. */
  renderValue?: (value: DateRange, format: string) => React.ReactNode;
  /** Custom heading above each month. */
  renderTitle?: (date: Date) => React.ReactNode;
  /** Called with the new value. */
  onChange?: (value: DateRange | null, event: React.SyntheticEvent) => void;
  /** Called when an item is picked. */
  onSelect?: (date: Date, event: React.SyntheticEvent) => void;
  /** Called when OK is pressed. */
  onOk?: (value: DateRange, event: React.SyntheticEvent) => void;
  /** Called when a shortcut is pressed. */
  onShortcutClick?: (range: Shortcut<DateRange>, event: React.MouseEvent) => void;
}
export const DateRangePicker = React.forwardRef<PickerHandle, DateRangePickerProps>(function DateRangePicker(props, ref) {
  const { value, defaultValue = null, defaultCalendarValue, format = 'yyyy-MM-dd', character = ' ~ ', ranges, showOneCalendar, showHeader = true, hoverRange, shouldDisableDate, renderValue, renderTitle, onChange, onSelect, onOk, onShortcutClick, oneTap, isoWeek, weekStart = 0, showWeekNumbers, showMeridiem, showMeridian, renderCell, locale: override } = props;
  const { locale, formatDate: custom } = useCustom();
  const words = { ...locale, ...override };
  const [range, setRange] = useControlled(value, defaultValue);
  const [start, setStart] = React.useState<Date | null>(range?.[0] ?? null);
  const [end, setEnd] = React.useState<Date | null>(range?.[1] ?? null);
  const [hover, setHover] = React.useState<Date | null>(null);
  const [month, setMonth] = React.useState(range?.[0] ?? defaultCalendarValue?.[0] ?? new Date());
  const hasTime = /H|h|mm|ss/.test(format);
  const show = (d: Date) => (custom ? custom(d, format) : formatDate(d, format, words));
  const commit = (next: DateRange | null, e: React.SyntheticEvent) => { setRange(next); onChange?.(next, e); };
  const around = (d: Date): DateRange => {
    if (typeof hoverRange === 'function') return hoverRange(d);
    if (hoverRange === 'month') return [new Date(d.getFullYear(), d.getMonth(), 1), new Date(d.getFullYear(), d.getMonth(), daysInMonth(d.getFullYear(), d.getMonth()))];
    const first = addDays(d, -((d.getDay() - (isoWeek ? 1 : weekStart) + 7) % 7));
    return [first, addDays(first, 6)];
  };
  const { onChange: _c, onSelect: _s, ...shell } = props;
  return (
    <PickerShell {...shell} ref={ref} haspopup="dialog" popupAutoWidth={false} caret={<CalendarIcon />}
      placeholder={props.placeholder ?? `${format}${character}${format}`} hasValue={!!range}
      display={range && (renderValue ? renderValue(range, format) : `${show(range[0])}${character}${show(range[1])}`)}
      onOpen={() => { setStart(range?.[0] ?? null); setEnd(range?.[1] ?? null); setMonth(range?.[0] ?? defaultCalendarValue?.[0] ?? new Date()); props.onOpen?.(); }}
      onClear={e => { setStart(null); setEnd(null); commit(null, e); }}
      popup={({ close }) => {
        const apply = (a: Date, b: Date, e: React.SyntheticEvent) => { setStart(a); setEnd(b); if (oneTap) { commit([a, b], e); close(); } };
        const pick = (d: Date, e: React.SyntheticEvent) => {
          onSelect?.(d, e);
          if (hoverRange) return apply(...around(d), e);
          if (!start || end) { setStart(d); setEnd(null); return; }
          apply(d < start ? d : start, d < start ? start : d, e);
        };
        const preview: DateRange | null = start && end ? [start, end] : hoverRange && hover ? around(hover) : start && hover ? (hover < start ? [hover, start] : [start, hover]) : null;
        const calendar = (offset: number) => {
          const shownMonth = addMonths(month, offset);
          return (
            <div>
              {renderTitle && <div className="pg-date-title">{renderTitle(shownMonth)}</div>}
              <MonthView month={shownMonth} isoWeek={isoWeek || showWeekNumbers} weekStart={weekStart} locale={words} renderCell={renderCell}
                disabled={shouldDisableDate && (d => shouldDisableDate(d, start))}
                isSelected={d => isSameDay(d, start) || isSameDay(d, end)}
                inRange={d => !!preview && d > startOfDay(preview[0]) && d < startOfDay(preview[1])}
                onSelect={pick} onHover={setHover} onMonthChange={d => setMonth(addMonths(d, -offset))} />
              {hasTime && <TimeColumns {...props} format={format} showMeridiem={showMeridiem ?? showMeridian} date={(offset ? end : start) ?? startOfDay(shownMonth)} onChange={d => (offset ? setEnd(d) : setStart(d))} />}
            </div>
          );
        };
        return (
          <div role="dialog" aria-label="Choose date range" className="pg-date">
            {showHeader && <div className="pg-date-header">{start ? show(start) : format}{character}{end ? show(end) : format}</div>}
            <div className="pg-date-range">{calendar(0)}{!showOneCalendar && calendar(1)}</div>
            <div className="pg-date-footer">
              <Shortcuts items={ranges ?? []} current={range} onPick={(next, item, e) => {
                setStart(next[0]); setEnd(next[1]); setMonth(next[0]); onShortcutClick?.(item, e);
                if (item.closeOverlay !== false) { commit(next, e); close(); }
              }} />
              {!oneTap && <Button size="xs" appearance="primary" disabled={!start || !end || start > end} onClick={e => { commit([start!, end!], e); onOk?.([start!, end!], e); close(); }}>{words.ok}</Button>}
            </div>
          </div>
        );
      }} />
  );
});

export interface TimePickerProps extends DatePickerProps {}
export const TimePicker = React.forwardRef<PickerHandle, TimePickerProps>(function TimePicker({ format = 'HH:mm', ...props }, ref) {
  return <DatePicker {...props} ref={mergeRefs(ref)} format={format} />;
});

export type TimeRangePickerProps = Omit<DateRangePickerProps, 'hoverRange' | 'showOneCalendar' | 'shouldDisableDate'>;
export const TimeRangePicker = React.forwardRef<PickerHandle, TimeRangePickerProps>(function TimeRangePicker(props, ref) {
  const { value, defaultValue = null, format = 'HH:mm', character = ' ~ ', ranges, showHeader = true, renderValue, onChange, onOk, onShortcutClick, showMeridiem, showMeridian, locale: override } = props;
  const { locale, formatDate: custom } = useCustom();
  const words = { ...locale, ...override };
  const [range, setRange] = useControlled(value, defaultValue);
  const fallback = () => startOfDay(new Date());
  const [start, setStart] = React.useState<Date>(range?.[0] ?? fallback());
  const [end, setEnd] = React.useState<Date>(range?.[1] ?? fallback());
  const show = (d: Date) => (custom ? custom(d, format) : formatDate(d, format, words));
  const commit = (next: DateRange | null, e: React.SyntheticEvent) => { setRange(next); onChange?.(next, e); };
  const { onChange: _c, onSelect: _s, ...shell } = props;
  return (
    <PickerShell {...shell} ref={ref} haspopup="dialog" popupAutoWidth={false} caret={<ClockIcon />}
      placeholder={props.placeholder ?? `${format}${character}${format}`} hasValue={!!range}
      display={range && (renderValue ? renderValue(range, format) : `${show(range[0])}${character}${show(range[1])}`)}
      onOpen={() => { setStart(range?.[0] ?? fallback()); setEnd(range?.[1] ?? fallback()); props.onOpen?.(); }}
      onClear={e => commit(null, e)}
      popup={({ close }) => (
        <div role="dialog" aria-label="Choose time range" className="pg-date">
          {showHeader && <div className="pg-date-header">{show(start)}{character}{show(end)}</div>}
          <div className="pg-date-range">
            <TimeColumns {...props} date={start} format={format} showMeridiem={showMeridiem ?? showMeridian} onChange={setStart} />
            <TimeColumns {...props} date={end} format={format} showMeridiem={showMeridiem ?? showMeridian} onChange={setEnd} />
          </div>
          <div className="pg-date-footer">
            <Shortcuts items={ranges ?? []} current={range} onPick={(next, item, e) => { setStart(next[0]); setEnd(next[1]); onShortcutClick?.(item, e); if (item.closeOverlay !== false) { commit(next, e); close(); } }} />
            <Button size="xs" appearance="primary" disabled={start > end} onClick={e => { commit([start, end], e); onOk?.([start, end], e); close(); }}>{words.ok}</Button>
          </div>
        </div>
      )} />
  );
});
