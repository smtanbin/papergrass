import * as React from 'react';
import { clamp, cx, useControlled, useEvent, useIsoLayoutEffect } from '../internal/utils';
import { daysInMonth, formatDate } from '../internal/date';
import { CalendarIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { Button } from '../Button';
import { PickerBaseProps, PickerHandle, PickerShell } from '../Picker/shell';

const ROW = 36;
interface Option {
  /** The number this entry stands for. */ value: number;
  /** Text shown. */ label: string }

/** One spinning drum. The centred row is the value. */
function Wheel({ label, options, value, disabled, onChange }: {
  /** Text shown. */ label: string;
  /** Entries on the wheel. */ options: Option[];
  /** The number this entry stands for. */ value: number;
  /** Blocks input. */ disabled?: boolean;
  /** Called with the new value. */ onChange: (value: number) => void }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const settle = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = React.useRef<{
  /** Pointer position when the drag began. */ y: number;
  /** Scroll position when the drag began. */ top: number;
  /** The pointer has moved far enough to drag. */ moved: boolean } | null>(null);
  const index = Math.max(0, options.findIndex(o => o.value === value));

  /** Tilts each row by its distance from the centre, so the list reads as a drum. */
  const turn = () => {
    const el = ref.current;
    if (!el) return;
    const centre = el.scrollTop / ROW;
    Array.from(el.children as HTMLCollectionOf<HTMLElement>).forEach((row, i) => {
      const away = clamp(i - centre, -4, 4);
      row.style.transform = `rotateX(${away * -20}deg)`;
      row.style.opacity = String(Math.max(0.15, 1 - Math.abs(away) * 0.33));
    });
  };
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (el && Math.round(el.scrollTop / ROW) !== index) el.scrollTop = index * ROW;
    turn();
  }, [index, options.length]);
  React.useEffect(() => () => clearTimeout(settle.current), []);

  const pick = (i: number) => {
    if (disabled) return;
    const next = clamp(i, 0, options.length - 1);
    ref.current?.scrollTo?.({ top: next * ROW, behavior: 'smooth' });
    if (options[next].value !== value) onChange(options[next].value);
  };
  // Commit once the drum stops moving.
  const onScroll = useEvent(() => {
    turn();
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = ref.current;
      if (!el || drag.current || disabled) return;
      const next = options[clamp(Math.round(el.scrollTop / ROW), 0, options.length - 1)];
      if (next && next.value !== value) onChange(next.value);
    }, 120);
  });

  return (
    <div ref={ref} role="spinbutton" tabIndex={disabled ? -1 : 0} aria-label={label} aria-disabled={disabled || undefined}
      aria-valuemin={options[0]?.value} aria-valuemax={options[options.length - 1]?.value} aria-valuenow={value} aria-valuetext={options[index]?.label}
      className="pg-wheel" onScroll={onScroll}
      onKeyDown={e => {
        const step: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5, Home: -options.length, End: options.length };
        if (e.key in step) { e.preventDefault(); pick(index + step[e.key]); }
      }}
      // Touch scrolls natively; this lets a mouse grab the drum too.
      onPointerDown={e => { if (e.pointerType === 'mouse' && !disabled) drag.current = { y: e.clientY, top: e.currentTarget.scrollTop, moved: false }; }}
      onPointerMove={e => {
        const d = drag.current;
        if (!d) return;
        if (!d.moved && Math.abs(e.clientY - d.y) > 4) { d.moved = true; e.currentTarget.setPointerCapture?.(e.pointerId); e.currentTarget.classList.add('pg-dragging'); }
        if (d.moved) e.currentTarget.scrollTop = d.top + d.y - e.clientY;
      }}
      onPointerUp={e => {
        const d = drag.current;
        drag.current = null;
        e.currentTarget.classList.remove('pg-dragging');
        if (d?.moved) pick(Math.round(e.currentTarget.scrollTop / ROW));
      }}
      onPointerCancel={() => { drag.current = null; }}>
      {options.map((o, i) => <div key={o.value} aria-hidden="true" className={cx('pg-wheel-row', { 'pg-selected': i === index })} onClick={() => pick(i)}>{o.label}</div>)}
    </div>
  );
}

export interface WheelDatePickerProps extends Omit<PickerBaseProps, 'onClean'> {
  /** The chosen date. */
  value?: Date | null;
  /** Initial date when uncontrolled. */
  defaultValue?: Date | null;
  /** Which wheels to show, and their order, e.g. "MMM dd yyyy" or "HH mm". */
  format?: string;
  /** How the closed field shows the date. */
  displayFormat?: string;
  /** Earliest date that can be chosen. Default: 100 years ago. */
  minDate?: Date;
  /** Latest date that can be chosen. Default: 100 years ahead. */
  maxDate?: Date;
  /** Minutes between entries on the minute wheel. Default 1. */
  minuteStep?: number;
  /** Shows the wheels on the page instead of behind a field. */
  inline?: boolean;
  /** Called with the chosen date. */
  onChange?: (value: Date | null, event?: React.SyntheticEvent) => void;
}

const range = (from: number, to: number, label: (n: number) => string = String, step = 1): Option[] =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => ({ value: from + i * step, label: label(from + i * step) }));
const two = (n: number) => String(n).padStart(2, '0');

function Wheels({ date, format, minDate, maxDate, minuteStep = 1, disabled, onChange }: {
  /** Date shown on the wheels. */ date: Date;
  /** Which wheels to show. */ format: string;
  /** Earliest date. */ minDate: Date;
  /** Latest date. */ maxDate: Date;
  /** Minutes between entries. */ minuteStep?: number;
  /** Blocks input. */ disabled?: boolean;
  /** Called with the new value. */ onChange: (d: Date) => void }) {
  const { locale } = useCustom();
  const set = (year: number, month: number, day: number, hour: number, minute: number) => {
    // Keep the day inside the new month, and the whole date inside the limits.
    const next = new Date(year, month, Math.min(day, daysInMonth(year, month)), hour, minute);
    onChange(new Date(clamp(next.getTime(), minDate.getTime(), maxDate.getTime())));
  };
  const [y, m, d, h, min] = [date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()];
  const twelve = /h|a/.test(format);
  const parts = format.match(/y+|M+|d+|H+|h+|m+|a+/g) ?? [];
  return (
    <div className="pg-wheels">
      {parts.map(token => {
        const k = token[0];
        const wheel = k === 'y' ? { label: 'Year', options: range(minDate.getFullYear(), maxDate.getFullYear()), value: y, set: (v: number) => set(v, m, d, h, min) }
          : k === 'M' ? { label: 'Month', options: range(0, 11, i => (token.length > 2 ? locale.months[i] : two(i + 1))), value: m, set: (v: number) => set(y, v, d, h, min) }
          : k === 'd' ? { label: 'Day', options: range(1, daysInMonth(y, m)), value: d, set: (v: number) => set(y, m, v, h, min) }
          : k === 'H' ? { label: locale.hours, options: range(0, 23, two), value: h, set: (v: number) => set(y, m, d, v, min) }
          : k === 'h' ? { label: locale.hours, options: range(1, 12), value: h % 12 || 12, set: (v: number) => set(y, m, d, (v % 12) + (h >= 12 ? 12 : 0), min) }
          : k === 'm' ? { label: locale.minutes, options: range(0, 59, two, minuteStep), value: min - (min % minuteStep), set: (v: number) => set(y, m, d, h, v) }
          : { label: 'AM or PM', options: [{ value: 0, label: 'AM' }, { value: 1, label: 'PM' }], value: h >= 12 ? 1 : 0, set: (v: number) => set(y, m, d, (h % 12) + (twelve ? v * 12 : 0), min) };
        return <Wheel key={k} label={wheel.label} options={wheel.options} value={wheel.value} disabled={disabled} onChange={wheel.set} />;
      })}
    </div>
  );
}

/** A date and time picker with spinning wheels, as on a phone. */
export const WheelDatePicker = React.forwardRef<PickerHandle, WheelDatePickerProps>(function WheelDatePicker(props, ref) {
  const { value, defaultValue = null, format = 'MMM dd yyyy', displayFormat, minDate, maxDate, minuteStep, inline, onChange, disabled, readOnly, className, style } = props;
  const { locale, formatDate: custom } = useCustom();
  const [date, setDate] = useControlled(value, defaultValue);
  const [draft, setDraft] = React.useState<Date>(() => date ?? new Date());
  const year = new Date().getFullYear();
  const min = minDate ?? new Date(year - 100, 0, 1), max = maxDate ?? new Date(year + 100, 11, 31, 23, 59);
  const within = (d: Date) => new Date(clamp(d.getTime(), min.getTime(), max.getTime()));
  const time = /h/.test(format) ? 'hh:mm aa' : /[Hm]/.test(format) ? 'HH:mm' : '';
  const shownAs = displayFormat ?? (time ? (/d/.test(format) ? `yyyy-MM-dd ${time}` : time) : 'yyyy-MM-dd');
  const commit = (d: Date | null, e?: React.SyntheticEvent) => { if (d?.getTime() !== date?.getTime()) { setDate(d); onChange?.(d, e); } };

  if (inline) {
    return (
      <div className={cx('pg-wheel-picker', className)} style={style} role="group" aria-label={props['aria-label'] ?? 'Choose date'}>
        <Wheels date={within(date ?? draft)} format={format} minDate={min} maxDate={max} minuteStep={minuteStep} disabled={disabled || readOnly}
          onChange={d => { setDraft(d); commit(d); }} />
      </div>
    );
  }
  const { onChange: _c, ...shell } = props;
  return (
    <PickerShell {...shell} ref={ref} haspopup="dialog" popupAutoWidth={false} caret={<CalendarIcon />}
      placeholder={props.placeholder ?? shownAs} hasValue={!!date}
      display={date && (custom ? custom(date, shownAs) : formatDate(date, shownAs, locale))}
      onOpen={() => { setDraft(within(date ?? new Date())); props.onOpen?.(); }}
      onClear={e => commit(null, e)}
      popup={({ close }) => (
        <div role="dialog" aria-label="Choose date" className="pg-wheel-picker">
          <Wheels date={draft} format={format} minDate={min} maxDate={max} minuteStep={minuteStep} onChange={setDraft} />
          <div className="pg-date-footer">
            <Button size="sm" appearance="subtle" onClick={close}>{locale.cancel}</Button>
            <Button size="sm" appearance="primary" onClick={e => { commit(draft, e); close(); }}>{locale.ok}</Button>
          </div>
        </div>
      )} />
  );
});
