import * as React from 'react';
import { cx, Color, Size, useControlled, clamp } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { StarIcon } from '../internal/icons';

interface SliderBase extends Omit<BaseProps<HTMLDivElement, 'onChange' | 'defaultValue'>, 'children'> {
  min?: number; max?: number; step?: number;
  size?: Size;
  disabled?: boolean; readOnly?: boolean; plaintext?: boolean;
  vertical?: boolean;
  /** Draw a mark at every step. */
  graduated?: boolean;
  /** Fill the bar up to the value. */
  progress?: boolean;
  tooltip?: boolean; keepTooltipOpen?: boolean;
  barClassName?: string; handleClassName?: string; handleStyle?: React.CSSProperties; handleTitle?: React.ReactNode;
  marks?: Array<{ value: number; label: React.ReactNode }>;
  renderMark?: (value: number) => React.ReactNode;
  renderTooltip?: (value: number) => React.ReactNode;
  getAriaValueText?: (value: number) => string;
}
export interface SliderProps extends SliderBase {
  value?: number; defaultValue?: number;
  onChange?: (value: number, event: React.SyntheticEvent) => void;
  onChangeCommitted?: (value: number, event: React.SyntheticEvent) => void;
}
export interface RangeSliderProps extends SliderBase {
  value?: [number, number]; defaultValue?: [number, number];
  /** Reject values that do not satisfy this. */
  constraint?: (value: [number, number]) => boolean;
  onChange?: (value: [number, number], event: React.SyntheticEvent) => void;
  onChangeCommitted?: (value: [number, number], event: React.SyntheticEvent) => void;
}

type CoreProps = SliderBase & {
  values: number[];
  range?: boolean;
  change: (values: number[], e: React.SyntheticEvent) => number[] | null;
  commit: (values: number[], e: React.SyntheticEvent) => void;
};
const SliderCore = React.forwardRef<HTMLDivElement, CoreProps>(function SliderCore(
  { as: As = 'div', classPrefix, className, values, range, change, commit, min = 0, max = 100, step = 1, size = 'md', disabled, readOnly, plaintext, vertical, graduated, progress = !!range, tooltip = true, keepTooltipOpen, barClassName, handleClassName, handleStyle, handleTitle, marks, renderMark, renderTooltip, getAriaValueText, ...rest }, ref,
) {
  const bar = React.useRef<HTMLDivElement>(null);
  const percent = (v: number) => ((v - min) / (max - min || 1)) * 100;
  const snap = (v: number) => clamp(Number((Math.round((v - min) / step) * step + min).toFixed(10)), min, max);
  const put = (index: number, raw: number, e: React.SyntheticEvent) => {
    const next = [...values];
    next[index] = snap(raw);
    if (range) next[index] = index === 0 ? Math.min(next[0], next[1]) : Math.max(next[0], next[1]);
    return change(next, e);
  };
  const locked = disabled || readOnly;
  const start = (e: React.PointerEvent) => {
    if (locked || !bar.current) return;
    e.preventDefault();
    const box = bar.current.getBoundingClientRect();
    const rtl = getComputedStyle(bar.current).direction === 'rtl';
    const at = (ev: { clientX: number; clientY: number }) => {
      let ratio = vertical ? (box.bottom - ev.clientY) / box.height : (ev.clientX - box.left) / box.width;
      if (rtl && !vertical) ratio = 1 - ratio;
      return min + clamp(ratio, 0, 1) * (max - min);
    };
    const first = at(e);
    const index = range && Math.abs(first - values[1]) < Math.abs(first - values[0]) ? 1 : 0;
    bar.current.querySelectorAll<HTMLElement>('[role="slider"]')[index]?.focus();
    let latest = put(index, first, e) ?? values;
    const move = (ev: PointerEvent) => {
      const next = [...latest];
      next[index] = snap(at(ev));
      if (range) next[index] = index === 0 ? Math.min(next[0], next[1]) : Math.max(next[0], next[1]);
      if (next[index] !== latest[index]) latest = change(next, ev as never) ?? latest;
    };
    const up = (ev: PointerEvent) => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); commit(latest, ev as never); };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
  const key = (index: number) => (e: React.KeyboardEvent) => {
    const page = Math.max(step, (max - min) / 10);
    const to: Record<string, number> = { ArrowRight: values[index] + step, ArrowUp: values[index] + step, ArrowLeft: values[index] - step, ArrowDown: values[index] - step, PageUp: values[index] + page, PageDown: values[index] - page, Home: min, End: max };
    if (!(e.key in to)) return;
    e.preventDefault();
    if (locked) return;
    const next = put(index, to[e.key], e);
    if (next) commit(next, e);
  };
  if (plaintext) return <span className="pg-plaintext">{values.join(' - ')}</span>;
  const [from, to] = range ? [percent(values[0]), percent(values[1])] : [0, percent(values[0])];
  const pos = vertical ? 'bottom' : 'insetInlineStart';
  const steps = graduated ? Math.min(200, Math.round((max - min) / step)) : 0;
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-slider', `pg-size-${size}`, { 'pg-slider-vertical': vertical, 'pg-disabled': disabled, 'pg-has-marks': marks || graduated }, className)}>
      <div ref={bar} className={cx('pg-slider-bar', barClassName)} onPointerDown={start}>
        {progress && <div className="pg-slider-fill" style={{ [pos]: `${from}%`, [vertical ? 'height' : 'width']: `${to - from}%` }} />}
        {graduated && Array.from({ length: steps + 1 }, (_, i) => {
          const v = min + i * step;
          return <span key={i} className="pg-slider-mark" style={{ [pos]: `${percent(v)}%` }}>{renderMark?.(v)}</span>;
        })}
        {marks?.map(m => <span key={m.value} className="pg-slider-mark" style={{ [pos]: `${percent(m.value)}%` }}>{m.label}</span>)}
        {values.map((v, i) => (
          <div key={i} role="slider" tabIndex={disabled ? -1 : 0} aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} aria-valuetext={getAriaValueText?.(v)}
            aria-orientation={vertical ? 'vertical' : 'horizontal'} aria-disabled={disabled || undefined} aria-readonly={readOnly || undefined}
            aria-label={rest['aria-label'] ?? (range ? (i ? 'Maximum' : 'Minimum') : 'Value')} onKeyDown={key(i)}
            className={cx('pg-slider-handle', handleClassName)} style={{ [pos]: `${percent(v)}%`, ...handleStyle }}>
            {handleTitle}
            {tooltip && <span className={cx('pg-slider-tip', { 'pg-visible': keepTooltipOpen })}>{renderTooltip ? renderTooltip(v) : v}</span>}
          </div>
        ))}
      </div>
    </As>
  );
});

export const Slider = React.forwardRef<HTMLDivElement, SliderProps>(function Slider({ value, defaultValue, onChange, onChangeCommitted, ...rest }, ref) {
  const [v, setV] = useControlled(value, defaultValue ?? rest.min ?? 0);
  return <SliderCore {...rest} ref={ref} values={[clamp(v, rest.min ?? 0, rest.max ?? 100)]}
    change={(n, e) => { setV(n[0]); onChange?.(n[0], e); return n; }} commit={(n, e) => onChangeCommitted?.(n[0], e)} />;
});
export const RangeSlider = React.forwardRef<HTMLDivElement, RangeSliderProps>(function RangeSlider({ value, defaultValue, constraint, onChange, onChangeCommitted, ...rest }, ref) {
  const [v, setV] = useControlled(value, defaultValue ?? [rest.min ?? 0, rest.min ?? 0]);
  return <SliderCore {...rest} ref={ref} range values={v}
    change={(n, e) => { const pair = [n[0], n[1]] as [number, number]; if (constraint && !constraint(pair)) return null; setV(pair); onChange?.(pair, e); return n; }}
    commit={(n, e) => onChangeCommitted?.([n[0], n[1]], e)} />;
});

export interface RateProps extends Omit<BaseProps<HTMLUListElement, 'onChange' | 'defaultValue'>, 'color'> {
  value?: number; defaultValue?: number; max?: number;
  allowHalf?: boolean; cleanable?: boolean;
  disabled?: boolean; readOnly?: boolean; plaintext?: boolean;
  size?: 'xs' | Size; color?: Color; vertical?: boolean;
  character?: React.ReactNode;
  renderCharacter?: (value: number, index: number) => React.ReactNode;
  name?: string;
  onChange?: (value: number, event: React.SyntheticEvent) => void;
  onChangeActive?: (value: number, event: React.SyntheticEvent) => void;
}
export const Rate = React.forwardRef<HTMLUListElement, RateProps>(function Rate(
  { as: As = 'ul', classPrefix, className, value, defaultValue = 0, max = 5, allowHalf, cleanable = true, disabled, readOnly, plaintext, size = 'md', color, vertical, character, renderCharacter, name, onChange, onChangeActive, ...rest }, ref,
) {
  const [rating, setRating] = useControlled(value, defaultValue);
  const [hover, setHover] = React.useState<number | null>(null);
  const shown = hover ?? rating;
  const step = allowHalf ? 0.5 : 1;
  const locked = disabled || readOnly;
  const set = (n: number, e: React.SyntheticEvent) => { if (locked || n === rating) return; setRating(n); onChange?.(n, e); };
  const at = (i: number, e: React.MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return allowHalf && e.clientX - box.left < box.width / 2 ? i + 0.5 : i + 1;
  };
  if (plaintext) return <span className="pg-plaintext">{rating} / {max}</span>;
  return (
    <As {...rest} ref={ref} role="slider" tabIndex={disabled ? -1 : 0} aria-label={rest['aria-label'] ?? 'Rating'} aria-valuemin={0} aria-valuemax={max} aria-valuenow={rating}
      aria-disabled={disabled || undefined} aria-readonly={readOnly || undefined} data-color={color}
      className={cx(classPrefix ?? 'pg-rate', `pg-size-${size}`, { 'pg-rate-vertical': vertical, 'pg-disabled': disabled, 'pg-readonly': readOnly }, className)}
      onMouseLeave={() => setHover(null)}
      onKeyDown={(e: React.KeyboardEvent) => {
        const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[e.key];
        if (d) { e.preventDefault(); set(clamp(rating + d, 0, max), e); }
      }}>
      {Array.from({ length: max }, (_, i) => {
        const fill = clamp(shown - i, 0, 1);
        const symbol = renderCharacter ? renderCharacter(shown, i) : character ?? <StarIcon />;
        return (
          <li key={i} aria-hidden="true" data-fill={fill}
            onMouseMove={e => { if (locked) return; const n = at(i, e); if (n !== hover) { setHover(n); onChangeActive?.(n, e); } }}
            onClick={e => { const n = at(i, e); set(cleanable && n === rating ? 0 : n, e); }}>
            <span>{symbol}</span>
            <span className="pg-rate-fill" style={{ width: `${fill * 100}%` }}>{symbol}</span>
          </li>
        );
      })}
      {name && <input type="hidden" name={name} value={rating} />}
    </As>
  );
});
