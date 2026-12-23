import * as React from 'react';
import { cx, Size, useControlled, mergeRefs, clamp, useIsoLayoutEffect } from '../internal/utils';
import { BaseProps, createComponent } from '../internal/component';
import { ChevronDown, ChevronUp, EyeIcon, EyeOffIcon } from '../internal/icons';
import { Button, ButtonProps } from '../Button';

export interface InputGroupCtx { disabled?: boolean }
export const InputGroupContext = React.createContext<InputGroupCtx>({});

type NativeInput = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange' | 'value' | 'defaultValue' | 'prefix'>;

export interface InputProps extends NativeInput {
  as?: React.ElementType; classPrefix?: string;
  size?: Size;
  htmlSize?: number;
  value?: string | number; defaultValue?: string | number;
  plaintext?: boolean;
  /** Ref to the input element. */
  inputRef?: React.Ref<HTMLInputElement>;
  onChange?: (value: string, event: React.ChangeEvent<HTMLInputElement>) => void;
  onPressEnter?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
}
export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { as: As = 'input', classPrefix, className, size = 'md', htmlSize, type = 'text', disabled, plaintext, inputRef, onChange, onPressEnter, onKeyDown, ...rest }, ref,
) {
  const group = React.useContext(InputGroupContext);
  if (plaintext) return <span className="pg-plaintext">{rest.value ?? rest.defaultValue ?? '-'}</span>;
  return <As {...rest} ref={inputRef ? mergeRefs(ref, inputRef) : ref} type={As === 'textarea' ? undefined : type} size={htmlSize} disabled={disabled || group.disabled}
    className={cx(classPrefix ?? 'pg-input', `pg-size-${size}`, className)}
    onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange?.(e.target.value, e)}
    onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => { onKeyDown?.(e); if (e.key === 'Enter') onPressEnter?.(e); }} />;
});

export interface TextareaProps extends Omit<InputProps, 'type' | 'htmlSize'> {
  autosize?: boolean; rows?: number; minRows?: number; maxRows?: number;
  resize?: React.CSSProperties['resize'];
}
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { autosize, rows = 3, minRows = rows, maxRows, resize = autosize ? 'none' : 'vertical', style, value, defaultValue = '', onChange, ...rest }, ref,
) {
  const [text, setText] = useControlled(value, defaultValue);
  const area = React.useRef<HTMLTextAreaElement>(null);
  useIsoLayoutEffect(() => {
    const el = area.current;
    if (!autosize || !el) return;
    el.style.height = 'auto';
    const line = parseFloat(getComputedStyle(el).lineHeight) || 20;
    const extra = el.offsetHeight - el.clientHeight + 12;
    el.style.height = `${clamp(el.scrollHeight + 2, line * minRows + extra, maxRows ? line * maxRows + extra : Infinity)}px`;
  }, [text, autosize, minRows, maxRows]);
  return <Input {...(rest as InputProps)} as="textarea" ref={mergeRefs(area, ref) as React.Ref<HTMLInputElement>} {...{ rows: autosize ? minRows : rows }}
    value={text} style={{ resize, ...style }} onChange={(v, e) => { setText(v); onChange?.(v, e); }} />;
});

/* InputGroup */
export interface InputGroupProps extends BaseProps { inside?: boolean; disabled?: boolean; size?: Size }
const BaseInputGroup = React.forwardRef<HTMLDivElement, InputGroupProps>(function InputGroup(
  { as: As = 'div', classPrefix, className, inside, disabled, size, ...rest }, ref,
) {
  return (
    <InputGroupContext.Provider value={{ disabled }}>
      <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-input-group', size && `pg-size-${size}`, { 'pg-inside': inside, 'pg-disabled': disabled }, className)} />
    </InputGroupContext.Provider>
  );
});
const InputGroupButton = React.forwardRef<HTMLElement, ButtonProps>(function InputGroupButton(props, ref) {
  const group = React.useContext(InputGroupContext);
  return <Button {...props} ref={ref} disabled={props.disabled ?? group.disabled} />;
});
export const InputGroup = Object.assign(BaseInputGroup, { Addon: createComponent('InputGroupAddon', 'addon', 'span'), Button: InputGroupButton });

/* NumberInput */
export interface NumberInputProps extends Omit<InputProps, 'value' | 'defaultValue' | 'onChange' | 'type'> {
  value?: number | string | null; defaultValue?: number | string;
  min?: number; max?: number; step?: number;
  decimalSeparator?: string;
  /** Format the number while the field is not focused. */
  formatter?: (value: number) => string;
  prefix?: React.ReactNode; postfix?: React.ReactNode; suffix?: React.ReactNode;
  /** Change the value with the mouse wheel while focused. */
  scrollable?: boolean;
  controls?: boolean | ((trigger: 'up' | 'down') => React.ReactNode);
  buttonAppearance?: ButtonProps['appearance'];
  onChange?: (value: number | null, event?: React.SyntheticEvent) => void;
}
const decimals = (n: number) => (String(n).split('.')[1] ?? '').length;
const BaseNumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(
  { value, defaultValue, min = -Infinity, max = Infinity, step = 1, decimalSeparator = '.', formatter, prefix, postfix, suffix = postfix, scrollable = true, controls = true, buttonAppearance = 'subtle', size = 'md', disabled, readOnly, plaintext, onChange, onBlur, onFocus, onKeyDown, className, ...rest }, ref,
) {
  const parse = (v: unknown) => (v === '' || v == null ? null : Number(String(v).replace(decimalSeparator, '.')));
  const [number, setNumber] = useControlled<number | null>(value === undefined ? undefined : parse(value), parse(defaultValue));
  const [draft, setDraft] = React.useState<string | null>(null);
  const [focused, setFocused] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  const plain = number === null || Number.isNaN(number) ? '' : String(number).replace('.', decimalSeparator);
  const shown = draft ?? (!focused && formatter && number !== null ? formatter(number) : plain);
  const commit = (n: number | null, e?: React.SyntheticEvent) => { if (n !== number) { setNumber(n); onChange?.(n, e); } };
  const nudge = (dir: 1 | -1, e?: React.SyntheticEvent) => {
    if (disabled || readOnly) return;
    const base = number ?? 0;
    setDraft(null);
    commit(clamp(Number((base + dir * step).toFixed(Math.max(decimals(step), decimals(base)))), min, max), e);
  };
  const wheel = React.useRef(nudge);
  wheel.current = nudge;
  React.useEffect(() => {
    const el = input.current;
    if (!el || !scrollable) return;
    const on = (e: WheelEvent) => { if (document.activeElement === el) { e.preventDefault(); wheel.current(e.deltaY < 0 ? 1 : -1); } };
    el.addEventListener('wheel', on, { passive: false });
    return () => el.removeEventListener('wheel', on);
  }, [scrollable]);
  if (plaintext) return <span className="pg-plaintext">{shown || '-'}</span>;
  const control = (dir: 'up' | 'down') => (typeof controls === 'function' ? controls(dir) : dir === 'up' ? <ChevronUp /> : <ChevronDown />);
  return (
    <div className={cx('pg-input-group pg-inside pg-number', `pg-size-${size}`, { 'pg-disabled': disabled }, className)}>
      {prefix && <span className="pg-addon">{prefix}</span>}
      <input {...rest} ref={mergeRefs(input, ref)} className="pg-input" inputMode="decimal" role="spinbutton" aria-valuenow={number ?? undefined}
        aria-valuemin={Number.isFinite(min) ? min : undefined} aria-valuemax={Number.isFinite(max) ? max : undefined}
        disabled={disabled} readOnly={readOnly} value={shown}
        onChange={e => {
          const text = e.target.value;
          if (!new RegExp(`^-?\\d*(\\${decimalSeparator}\\d*)?$`).test(text)) return;
          setDraft(text);
          const n = parse(text);
          if (n === null || !Number.isNaN(n)) commit(n, e);
        }}
        onFocus={e => { setFocused(true); onFocus?.(e); }}
        onBlur={e => { setFocused(false); setDraft(null); if (number !== null) commit(clamp(number, min, max), e); onBlur?.(e); }}
        onKeyDown={e => {
          onKeyDown?.(e);
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); nudge(e.key === 'ArrowUp' ? 1 : -1, e); }
        }} />
      {suffix && <span className="pg-addon">{suffix}</span>}
      {controls !== false && (
        <span className="pg-number-controls">
          <Button appearance={buttonAppearance} tabIndex={-1} aria-label="Increment" disabled={disabled || readOnly || (number ?? 0) >= max} onClick={e => nudge(1, e)}>{control('up')}</Button>
          <Button appearance={buttonAppearance} tabIndex={-1} aria-label="Decrement" disabled={disabled || readOnly || (number ?? 0) <= min} onClick={e => nudge(-1, e)}>{control('down')}</Button>
        </span>
      )}
    </div>
  );
});
export const NumberInput = Object.assign(BaseNumberInput, { Addon: InputGroup.Addon, Button: InputGroupButton });
export const InputNumber = NumberInput;

/* PasswordInput */
export interface PasswordInputProps extends Omit<InputProps, 'type'> {
  visible?: boolean; defaultVisible?: boolean;
  startIcon?: React.ReactNode; endIcon?: React.ReactNode;
  renderVisibilityIcon?: (visible: boolean) => React.ReactNode;
  onVisibleChange?: (visible: boolean) => void;
}
export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { visible, defaultVisible = false, startIcon, endIcon, renderVisibilityIcon, onVisibleChange, disabled, size = 'md', className, ...rest }, ref,
) {
  const [shown, setShown] = useControlled(visible, defaultVisible);
  return (
    <InputGroup inside size={size} disabled={disabled} className={className}>
      {startIcon && <span className="pg-addon">{startIcon}</span>}
      <Input autoComplete="current-password" {...rest} ref={ref} size={size} type={shown ? 'text' : 'password'} />
      {endIcon && <span className="pg-addon">{endIcon}</span>}
      <button type="button" className="pg-close" disabled={disabled} aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown}
        onClick={() => { setShown(!shown); onVisibleChange?.(!shown); }}>
        {renderVisibilityIcon ? renderVisibilityIcon(shown) : shown ? <EyeIcon /> : <EyeOffIcon />}
      </button>
    </InputGroup>
  );
});

export interface PasswordStrengthMeterProps extends BaseProps {
  level?: number; max?: number;
  label?: React.ReactNode;
}
export const PasswordStrengthMeter = React.forwardRef<HTMLDivElement, PasswordStrengthMeterProps>(function PasswordStrengthMeter(
  { as: As = 'div', classPrefix, className, level = 0, max = 4, label, ...rest }, ref,
) {
  const ratio = level / max;
  const tone = ratio <= 0.25 ? 'red' : ratio <= 0.5 ? 'orange' : ratio <= 0.75 ? 'yellow' : 'green';
  return (
    <As {...rest} ref={ref} role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={level} aria-label={typeof label === 'string' ? label : 'Password strength'}
      data-color={tone} className={cx(classPrefix ?? 'pg-strength', className)}>
      <div>{Array.from({ length: max }, (_, i) => <i key={i} className={cx({ 'pg-active': i < level })} />)}</div>
      {label && <span>{label}</span>}
    </As>
  );
});

/* MaskedInput */
export interface MaskedInputProps extends InputProps {
  /** Each entry is a RegExp for one typed character or a literal string. */
  mask: Array<RegExp | string> | ((raw: string) => Array<RegExp | string>);
  /** Character shown for positions not yet typed. */
  placeholderChar?: string;
  keepCharPositions?: boolean;
  showMask?: boolean;
  guide?: boolean;
}
export function applyMask(raw: string, mask: Array<RegExp | string>) {
  let out = '', literals = '', i = 0;
  for (const slot of mask) {
    if (typeof slot === 'string') { literals += slot; if (raw[i] === slot) i++; continue; }
    while (i < raw.length && !slot.test(raw[i])) i++;
    if (i >= raw.length) break;
    out += literals + raw[i++];
    literals = '';
  }
  return out;
}
export const MaskedInput = React.forwardRef<HTMLInputElement, MaskedInputProps>(function MaskedInput(
  { mask, value, defaultValue = '', placeholderChar = '_', keepCharPositions: _k, showMask, guide = true, placeholder, onChange, ...rest }, ref,
) {
  const resolve = (raw: string) => (typeof mask === 'function' ? mask(raw) : mask);
  const [text, setText] = useControlled(value === undefined ? undefined : String(value), String(defaultValue));
  const template = resolve(text).map(s => (typeof s === 'string' ? s : placeholderChar)).join('');
  return <Input {...rest} ref={ref} value={applyMask(text, resolve(text))} placeholder={placeholder ?? (showMask || (guide && !text) ? template : undefined)}
    onChange={(v, e) => { const next = applyMask(v, resolve(v)); setText(next); onChange?.(next, e); }} />;
});

/* PinInput */
export interface PinInputProps extends Omit<BaseProps<HTMLDivElement, 'onChange' | 'defaultValue' | 'placeholder'>, 'children'> {
  length?: number; value?: string; defaultValue?: string;
  type?: 'numeric' | 'alphabetic' | 'alphanumeric' | RegExp;
  attached?: boolean; autoFocus?: boolean; disabled?: boolean; readOnly?: boolean; plaintext?: boolean;
  mask?: boolean; otp?: boolean; placeholder?: string; name?: string; form?: string;
  size?: Size;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
}
const pinPatterns = { numeric: /^\d$/, alphabetic: /^[A-Za-z]$/, alphanumeric: /^[A-Za-z0-9]$/ };
export const PinInput = React.forwardRef<HTMLDivElement, PinInputProps>(function PinInput(
  { as: As = 'div', classPrefix, className, length = 4, value, defaultValue = '', type = 'numeric', attached, autoFocus, disabled, readOnly, plaintext, mask, otp, placeholder = '', name, form, size = 'md', onChange, onComplete, ...rest }, ref,
) {
  const [text, setText] = useControlled(value, defaultValue);
  const cells = React.useRef<Array<HTMLInputElement | null>>([]);
  const test = type instanceof RegExp ? type : pinPatterns[type];
  const update = (next: string) => {
    const trimmed = next.slice(0, length);
    if (trimmed === text) return;
    setText(trimmed); onChange?.(trimmed);
    if (trimmed.length === length) onComplete?.(trimmed);
  };
  const focus = (i: number) => cells.current[clamp(i, 0, length - 1)]?.focus();
  const insert = (i: number, chars: string) => {
    const valid = Array.from(chars).filter(c => new RegExp(test).test(c)).join('');
    if (!valid) return;
    const at = Math.min(i, text.length);
    update(text.slice(0, at) + valid + text.slice(at + valid.length));
    focus(at + valid.length);
  };
  if (plaintext) return <span className="pg-plaintext">{text ? (mask ? '•'.repeat(text.length) : text) : '-'}</span>;
  return (
    <As role="group" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-pin', `pg-size-${size}`, { 'pg-attached': attached }, className)}>
      {Array.from({ length }, (_, i) => (
        <input key={i} ref={el => { cells.current[i] = el; }} className="pg-input" type={mask ? 'password' : 'text'} inputMode={type === 'numeric' ? 'numeric' : 'text'}
          autoComplete={otp ? 'one-time-code' : 'off'} autoFocus={autoFocus && i === 0} disabled={disabled} readOnly={readOnly} placeholder={placeholder}
          aria-label={`Character ${i + 1} of ${length}`} value={text[i] ?? ''}
          onFocus={e => e.target.select()}
          onChange={e => { const v = e.target.value; if (!readOnly) insert(i, v.length > 1 && text[i] ? v.replace(text[i], '') : v); }}
          onPaste={e => { e.preventDefault(); if (!readOnly) insert(i, e.clipboardData.getData('text')); }}
          onKeyDown={e => {
            if (e.key === 'Backspace') { e.preventDefault(); if (readOnly) return; const at = text[i] ? i : i - 1; if (at >= 0) { update(text.slice(0, at) + text.slice(at + 1)); focus(at); } }
            if (e.key === 'ArrowLeft') { e.preventDefault(); focus(i - 1); }
            if (e.key === 'ArrowRight') { e.preventDefault(); focus(i + 1); }
          }} />
      ))}
      {name && <input type="hidden" name={name} form={form} value={text} />}
    </As>
  );
});
