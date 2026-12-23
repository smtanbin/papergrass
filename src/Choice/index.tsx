import * as React from 'react';
import { cx, Color, Size, useControlled, mergeRefs } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { CheckIcon } from '../internal/icons';

type Change<V> = (value: V, checked: boolean, event: React.ChangeEvent<HTMLInputElement>) => void;
interface Flags {
  /** Blocks input. */ disabled?: boolean;
  /** Shows the value without allowing changes. */ readOnly?: boolean;
  /** Shows the value as plain text. */ plaintext?: boolean }

/* Checkbox */
interface CheckGroupCtx extends Flags {
  /** Current value. */ value: any[];
  /** Name sent with a form. */ name?: string;
  /** Lays items out in a row. */ inline?: boolean;
  /** Adds or removes a value from the group. */ toggle: (v: any, checked: boolean, e: React.ChangeEvent) => void }
const CheckGroupContext = React.createContext<CheckGroupCtx | null>(null);
export interface CheckboxProps extends Omit<BaseProps<HTMLDivElement, 'onChange'>, 'onClick'>, Flags {
  /** Cut-paper look with texture and shadows. On by default; set false for the plain look. */
  paper?: boolean;
  /** Accent colour. */
  color?: Color;
  /** Whether it is on. */
  checked?: boolean;
  /** Starts on (uncontrolled). */ defaultChecked?: boolean;
  /** Shows the partly-checked state. */ indeterminate?: boolean;
  /** Set false to hide the box. */
  checkable?: boolean;
  /** Whether clicking the label toggles the box. */
  labelClickable?: boolean;
  /** Lays items out in a row. */
  inline?: boolean;
  /** Name sent with a form. */ name?: string;
  /** Current value. */ value?: any;
  /** Extra attributes for the native input. */
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  /** Ref to the native input. */
  inputRef?: React.Ref<HTMLInputElement>;
  /** Called with the new value. */
  onChange?: Change<any>;
  /** Called on click. */
  onClick?: React.MouseEventHandler;
  /** Called when the box itself is clicked. */
  onCheckboxClick?: React.MouseEventHandler;
}
export const Checkbox = React.forwardRef<HTMLDivElement, CheckboxProps>(function Checkbox(
  { as: As = 'div', classPrefix, className, paper = true, color, checked, defaultChecked = false, indeterminate, checkable = true, labelClickable = true, inline, name, value, disabled, readOnly, plaintext, inputProps, inputRef, onChange, onCheckboxClick, children, ...rest }, ref,
) {
  const group = React.useContext(CheckGroupContext);
  const [inner, setInner] = useControlled(checked, defaultChecked);
  const on = group ? group.value.includes(value) : inner;
  const off = disabled ?? group?.disabled;
  const locked = readOnly ?? group?.readOnly;
  const input = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => { if (input.current) input.current.indeterminate = !!indeterminate; });
  if (plaintext ?? group?.plaintext) return on ? <div className="pg-plaintext">{children}</div> : null;
  const Label = labelClickable ? 'label' : 'span';
  return (
    <As {...rest} ref={ref} data-color={color} className={cx(classPrefix ?? 'pg-check', 'pg-checkbox', { 'pg-paper': paper, 'pg-inline': inline ?? group?.inline, 'pg-disabled': off, 'pg-checked': on }, className)}>
      <Label>
        {checkable && <span className="pg-check-control" onClick={onCheckboxClick}>
          <input {...inputProps} ref={mergeRefs(input, inputRef)} type="checkbox" name={name ?? group?.name} value={value === undefined ? undefined : String(value)}
            checked={on} disabled={off} aria-readonly={locked || undefined}
            onChange={e => {
              if (locked) return;
              setInner(e.target.checked);
              group?.toggle(value, e.target.checked, e);
              onChange?.(value, e.target.checked, e);
            }} />
          {indeterminate ? <i className="pg-check-mixed" /> : <CheckIcon />}
        </span>}
        <span>{children}</span>
      </Label>
    </As>
  );
});

export interface CheckboxGroupProps extends Omit<BaseProps<HTMLDivElement, 'onChange' | 'defaultValue'>, 'role'>, Flags {
  /** Current value. */
  value?: any[];
  /** Initial value when uncontrolled. */ defaultValue?: any[];
  /** Name sent with a form. */
  name?: string;
  /** Lays items out in a row. */ inline?: boolean;
  /** Called with the new value. */
  onChange?: (value: any[], event: React.ChangeEvent) => void;
}
export const CheckboxGroup = React.forwardRef<HTMLDivElement, CheckboxGroupProps>(function CheckboxGroup(
  { as: As = 'div', classPrefix, className, value, defaultValue = [], name, inline, disabled, readOnly, plaintext, onChange, ...rest }, ref,
) {
  const [list, setList] = useControlled(value === null ? [] : value, defaultValue);
  const toggle: CheckGroupCtx['toggle'] = (v, checked, e) => {
    const next = checked ? [...list, v] : list.filter(x => x !== v);
    setList(next); onChange?.(next, e);
  };
  return (
    <CheckGroupContext.Provider value={{ value: list, toggle, name, inline, disabled, readOnly, plaintext }}>
      <As {...rest} ref={ref} role="group" className={cx(classPrefix ?? 'pg-check-group', { 'pg-inline': inline }, className)} />
    </CheckGroupContext.Provider>
  );
});

/* Radio */
interface RadioCtx extends Flags {
  /** Current value. */ value: any;
  /** Name sent with a form. */ name: string;
  /** Lays items out in a row. */ inline?: boolean;
  /** Chooses a value in the group. */ select: (v: any, e: React.ChangeEvent<HTMLInputElement>) => void }
const RadioContext = React.createContext<RadioCtx | null>(null);
export interface RadioProps extends Omit<BaseProps<HTMLDivElement, 'onChange'>, 'role'>, Flags {
  /** Cut-paper look with texture and shadows. On by default; set false for the plain look. */
  paper?: boolean;
  /** Accent colour. */
  color?: Color;
  /** Whether it is on. */
  checked?: boolean;
  /** Starts on (uncontrolled). */ defaultChecked?: boolean;
  /** Lays items out in a row. */
  inline?: boolean;
  /** Name sent with a form. */ name?: string;
  /** Current value. */ value?: any;
  /** Extra attributes for the native input. */
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  /** Ref to the native input. */
  inputRef?: React.Ref<HTMLInputElement>;
  /** Called with the new value. */
  onChange?: Change<any>;
}
export const Radio = React.forwardRef<HTMLDivElement, RadioProps>(function Radio(
  { as: As = 'div', classPrefix, className, paper = true, color, checked, defaultChecked = false, inline, name, value, disabled, readOnly, plaintext, inputProps, inputRef, onChange, children, ...rest }, ref,
) {
  const group = React.useContext(RadioContext);
  const [inner, setInner] = useControlled(checked, defaultChecked);
  const on = group ? group.value === value : inner;
  const off = disabled ?? group?.disabled;
  if (plaintext ?? group?.plaintext) return on ? <div className="pg-plaintext">{children}</div> : null;
  return (
    <As {...rest} ref={ref} data-color={color} className={cx(classPrefix ?? 'pg-check', 'pg-radio', { 'pg-paper': paper, 'pg-inline': inline ?? group?.inline, 'pg-disabled': off, 'pg-checked': on }, className)}>
      <label>
        <span className="pg-check-control">
          <input {...inputProps} ref={inputRef} type="radio" name={name ?? group?.name} value={value === undefined ? undefined : String(value)} checked={on} disabled={off}
            onChange={e => { if (readOnly ?? group?.readOnly) return; setInner(e.target.checked); group?.select(value, e); onChange?.(value, e.target.checked, e); }} />
          <i />
        </span>
        <span>{children}</span>
      </label>
    </As>
  );
});

export interface RadioGroupProps extends Omit<BaseProps<HTMLDivElement, 'onChange' | 'defaultValue'>, 'role'>, Flags {
  /** Current value. */
  value?: any;
  /** Initial value when uncontrolled. */ defaultValue?: any;
  /** Name sent with a form. */
  name?: string;
  /** Lays items out in a row. */ inline?: boolean;
  /** Look of the group. */
  appearance?: 'default' | 'picker';
  /** Called with the new value. */
  onChange?: (value: any, event: React.ChangeEvent<HTMLInputElement>) => void;
}
export const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  { as: As = 'div', classPrefix, className, value, defaultValue, name, inline, appearance = 'default', disabled, readOnly, plaintext, onChange, ...rest }, ref,
) {
  const auto = React.useId();
  const [current, setCurrent] = useControlled(value, defaultValue);
  return (
    <RadioContext.Provider value={{ value: current, name: name ?? auto, inline: inline || appearance === 'picker', disabled, readOnly, plaintext, select: (v, e) => { setCurrent(v); onChange?.(v, e); } }}>
      <As {...rest} ref={ref} role="radiogroup" className={cx(classPrefix ?? 'pg-radio-group', `pg-radio-group-${appearance}`, { 'pg-inline': inline }, className)} />
    </RadioContext.Provider>
  );
});

/* RadioTile */
export interface RadioTileProps extends Omit<BaseProps<HTMLLabelElement, 'onChange'>, 'role'> {
  /** Value this tile stands for. */
  value?: any;
  /** Whether it is on. */ checked?: boolean;
  /** Starts on (uncontrolled). */ defaultChecked?: boolean;
  /** Blocks input. */ disabled?: boolean;
  /** Icon beside the label. */
  icon?: React.ReactNode;
  /** Main text of the tile. */ label?: React.ReactNode;
  /** Name sent with a form. */ name?: string;
  /** Called with the new value. */
  onChange?: (value: any, event: React.ChangeEvent<HTMLInputElement>) => void;
}
export const RadioTile = React.forwardRef<HTMLLabelElement, RadioTileProps>(function RadioTile(
  { as: As = 'label', classPrefix, className, value, checked, defaultChecked = false, disabled, icon, label, name, onChange, children, ...rest }, ref,
) {
  const group = React.useContext(RadioContext);
  const [inner, setInner] = useControlled(checked, defaultChecked);
  const on = group ? group.value === value : inner;
  const off = disabled ?? group?.disabled;
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-tile', { 'pg-checked': on, 'pg-disabled': off }, className)}>
      <input type="radio" className="pg-sr-only" name={name ?? group?.name} checked={on} disabled={off}
        onChange={e => { setInner(true); group?.select(value, e); onChange?.(value, e); }} />
      {icon && <span className="pg-tile-icon">{icon}</span>}
      <span><strong>{label}</strong><span className="pg-muted">{children}</span></span>
      {on && <CheckIcon className="pg-tile-check" />}
    </As>
  );
});
export const RadioTileGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(function RadioTileGroup(props, ref) {
  return <RadioGroup {...props} ref={ref} className={cx('pg-tile-group', props.className)} />;
});

/* Toggle */
export interface ToggleProps extends Omit<BaseProps<HTMLLabelElement, 'onChange'>, 'color'>, Flags {
  /** Cut-paper look with texture and shadows. On by default; set false for the plain look. */
  paper?: boolean;
  /** Accent colour. */
  color?: Color;
  /** Switch size. */ size?: 'xs' | Size;
  /** Whether it is on. */
  checked?: boolean;
  /** Starts on (uncontrolled). */ defaultChecked?: boolean;
  /** Shows a spinner and blocks input. */ loading?: boolean;
  /** Content inside the switch when on. */
  checkedChildren?: React.ReactNode;
  /** Content inside the switch when off. */ unCheckedChildren?: React.ReactNode;
  /** Text beside the switch. */
  label?: string;
  /** Side the text sits on. */ labelPlacement?: 'start' | 'end';
  /** Screen reader texts. */
  locale?: {
  /** Screen reader text for the on state. */ on?: string;
  /** Screen reader text for the off state. */ off?: string };
  /** Name sent with a form. */
  name?: string;
  /** Called with the new value. */
  onChange?: (checked: boolean, event: React.ChangeEvent<HTMLInputElement>) => void;
}
export const Toggle = React.forwardRef<HTMLLabelElement, ToggleProps>(function Toggle(
  { as: As = 'label', classPrefix, className, paper = true, color, size = 'md', checked, defaultChecked = false, disabled, readOnly, plaintext, loading, checkedChildren, unCheckedChildren, label, labelPlacement = 'end', locale, name, onChange, children = label, ...rest }, ref,
) {
  const [on, setOn] = useControlled(checked, defaultChecked);
  if (plaintext) return <span className="pg-plaintext">{on ? checkedChildren ?? locale?.on ?? 'On' : unCheckedChildren ?? locale?.off ?? 'Off'}</span>;
  const text = children && <span className="pg-toggle-label">{children}</span>;
  return (
    <As {...rest} ref={ref} data-color={color} className={cx(classPrefix ?? 'pg-toggle', `pg-size-${size}`, { 'pg-paper': paper, 'pg-checked': on, 'pg-disabled': disabled || loading }, className)}>
      {labelPlacement === 'start' && text}
      <input type="checkbox" role="switch" className="pg-sr-only" name={name} checked={on} disabled={disabled || loading} aria-readonly={readOnly || undefined}
        aria-label={!children ? (on ? locale?.on ?? 'On' : locale?.off ?? 'Off') : undefined}
        onChange={e => { if (readOnly) return; setOn(e.target.checked); onChange?.(e.target.checked, e); }} />
      <span className="pg-toggle-track" aria-hidden="true">
        <span className="pg-toggle-text">{on ? checkedChildren : unCheckedChildren}</span>
        <span className="pg-toggle-thumb">{loading && <span className="pg-spinner" />}</span>
      </span>
      {labelPlacement === 'end' && text}
    </As>
  );
});

/* SegmentedControl */
export interface SegmentedControlProps extends Omit<BaseProps<HTMLDivElement, 'onChange' | 'defaultValue'>, 'children'> {
  /** Cut-paper look with texture and shadows. On by default; set false for the plain look. */
  paper?: boolean;
  /** The choices. */
  data: Array<{
  /** Text of a choice. */ label: React.ReactNode;
  /** Current value. */ value: string | number;
  /** Blocks input. */ disabled?: boolean } | string>;
  /** Current value. */
  value?: string | number;
  /** Initial value when uncontrolled. */ defaultValue?: string | number;
  /** Look of the selection marker. */
  indicator?: 'pill' | 'underline';
  /** Name sent with a form. */
  name?: string;
  /** Stretches to the parent width. */ block?: boolean;
  /** Control size. */ size?: Size;
  /** Blocks input. */ disabled?: boolean;
  /** Shows the value without allowing changes. */ readOnly?: boolean;
  /** Shows the value as plain text. */ plaintext?: boolean;
  /** Called with the new value. */
  onChange?: (value: string | number, event: React.ChangeEvent<HTMLInputElement>) => void;
}
export const SegmentedControl = React.forwardRef<HTMLDivElement, SegmentedControlProps>(function SegmentedControl(
  { as: As = 'div', classPrefix, className, paper = true, data, value, defaultValue, indicator = 'pill', name, block, size = 'md', disabled, readOnly, plaintext, onChange, ...rest }, ref,
) {
  const auto = React.useId();
  const items = data.map(d => (typeof d === 'string' ? { label: d, value: d as string | number, disabled: false } : d));
  const [current, setCurrent] = useControlled(value, defaultValue ?? items[0]?.value);
  if (plaintext) return <span className="pg-plaintext">{items.find(i => i.value === current)?.label}</span>;
  return (
    <As role="radiogroup" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-segmented', `pg-segmented-${indicator}`, `pg-size-${size}`, { 'pg-paper': paper, 'pg-block': block }, className)}>
      {items.map(item => (
        <label key={item.value} className={cx({ 'pg-checked': current === item.value, 'pg-disabled': disabled || item.disabled })}>
          <input type="radio" className="pg-sr-only" name={name ?? auto} checked={current === item.value} disabled={disabled || item.disabled}
            onChange={e => { if (readOnly) return; setCurrent(item.value); onChange?.(item.value, e); }} />
          {item.label}
        </label>
      ))}
    </As>
  );
});
