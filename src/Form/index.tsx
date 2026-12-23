import * as React from 'react';
import { cx, textOf, useControlled, useEvent } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { CheckResult, SchemaModel, Type } from '../Schema';
import { Input } from '../Input';
import { Button } from '../Button';

export type CheckTrigger = 'change' | 'blur' | 'none';
type Value = Record<string, any>;
type Errors = Record<string, any>;

interface FormCtx {
  /** Current values. */
  value: Value;
  /** Current error messages. */ errors: Errors;
  /** When fields are validated. */
  checkTrigger: CheckTrigger;
  /** Fields read errors from the form. */ errorFromContext: boolean;
  /** Blocks input. */
  disabled?: boolean;
  /** Shows the value without allowing changes. */ readOnly?: boolean;
  /** Shows the value as plain text. */ plaintext?: boolean;
  /** Stores a field value. */
  setField: (name: string, value: any, event?: React.SyntheticEvent) => Value;
  /** Validates one field. */
  checkField: (name: string, data: Value, rule?: Type) => void;
  /** Makes something known to its parent. */
  register: (name: string, rule?: Type, label?: string) => () => void;
  /** Label text per field. */
  labels: React.MutableRefObject<Record<string, string>>;
}
const FormContext = React.createContext<FormCtx | null>(null);
interface GroupCtx {
  /** Id of the control. */ controlId: string;
  /** Makes something known to its parent. */ register: (part: 'label' | 'help', on: boolean) => void;
  /** The group has a label. */ hasLabel: boolean;
  /** The group has help text. */ hasHelp: boolean;
  /** Field name. */ name?: string;
  /** Records the field name. */ setName: (n: string) => void }
const GroupContext = React.createContext<GroupCtx | null>(null);

export interface FormHandle {
  /** The form element. */
  root: HTMLFormElement | null;
  /** Validates everything; returns true when it passes. */
  check: (callback?: (errors: Errors) => void) => boolean;
  /** Validates one field. */
  checkForField: (name: string, callback?: (result: CheckResult) => void) => boolean;
  /** Validates everything, waiting for async rules. */
  checkAsync: () => Promise<{
  /** True when any field has an error. */ hasError: boolean;
  /** The current errors. */ formError: Errors }>;
  /** Validates one field, waiting for async rules. */
  checkForFieldAsync: (name: string) => Promise<CheckResult>;
  /** Clears all errors. */
  cleanErrors: (callback?: () => void) => void;
  /** Clears one field's error. */
  cleanErrorForField: (name: string, callback?: () => void) => void;
  /** Clears all errors. */
  resetErrors: () => void;
  /** Restores the initial values. */
  reset: () => void;
  /** Validates and submits. */
  submit: () => void;
}
export interface FormProps extends Omit<React.FormHTMLAttributes<HTMLFormElement>, 'onChange' | 'onError' | 'onSubmit' | 'onReset'> {
  /** Element or component to render. */
  as?: React.ElementType;
  /** Replaces the base CSS class. */ classPrefix?: string;
  /** How labels and fields are arranged. */
  layout?: 'vertical' | 'horizontal' | 'inline';
  /** Fields fill the width. */
  fluid?: boolean;
  /** The values of all fields. */
  formValue?: Value;
  /** Initial values when uncontrolled. */ formDefaultValue?: Value;
  /** Errors to show, keyed by field name. */ formError?: Errors;
  /** When fields are validated. */
  checkTrigger?: CheckTrigger;
  /** Schema used to validate. */
  model?: SchemaModel;
  /** Return errors keyed by field name; used instead of `model`. */
  resolver?: (value: Value) => Errors | Promise<Errors>;
  /** Blocks input. */
  disabled?: boolean;
  /** Shows the value without allowing changes. */ readOnly?: boolean;
  /** Shows the value as plain text. */ plaintext?: boolean;
  /** Show errors under controls. */
  errorFromContext?: boolean;
  /** Treat dotted names such as `address.city` as nested objects. */
  nestedField?: boolean;
  /** Called with the new value. */
  onChange?: (value: Value, event?: React.SyntheticEvent) => void;
  /** Called with the errors after validating. */
  onCheck?: (errors: Errors) => void;
  /** Called when a submit fails validation. */
  onError?: (errors: Errors) => void;
  /** Called when a valid form is submitted. */
  onSubmit?: (value: Value | null, event?: React.FormEvent<HTMLFormElement>) => void;
  /** Called when the form is reset. */
  onReset?: (value: Value | null, event?: React.FormEvent<HTMLFormElement>) => void;
}

const getPath = (obj: Value, path: string) => path.split('.').reduce<any>((v, k) => v?.[k], obj);
const setPath = (obj: Value, path: string, value: unknown): Value => {
  const [head, ...rest] = path.split('.');
  return { ...obj, [head]: rest.length ? setPath(obj?.[head] ?? {}, rest.join('.'), value) : value };
};

const BaseForm = React.forwardRef<FormHandle, FormProps>(function Form(
  { as: As = 'form', classPrefix, className, layout = 'vertical', fluid, formValue, formDefaultValue = {}, formError, checkTrigger = 'change', model, resolver, disabled, readOnly, plaintext, errorFromContext = true, nestedField, onChange, onCheck, onError, onSubmit, onReset, children, ...rest }, ref,
) {
  const root = React.useRef<HTMLFormElement>(null);
  const [value, setValue] = useControlled(formValue, formDefaultValue);
  const [errors, setErrors] = useControlled<Errors>(formError, {});
  const latest = React.useRef(value); latest.current = value;
  const latestErrors = React.useRef(errors); latestErrors.current = errors;
  const rules = React.useRef(new Map<string, Type>());
  const labels = React.useRef<Record<string, string>>({});

  const publish = (next: Errors) => {
    latestErrors.current = next;
    setErrors(next); onCheck?.(next);
    if (Object.keys(next).length) onError?.(next);
  };
  const names = () => Array.from(new Set([...Object.keys(model?.fields ?? {}), ...rules.current.keys()]));
  const read = (data: Value, name: string) => (nestedField ? getPath(data, name) : data[name]);
  const ruleFor = (name: string) => rules.current.get(name) ?? model?.fields[name];
  const validate = (name: string, data: Value): CheckResult => ruleFor(name)?.check(read(data, name), data) ?? { hasError: false };
  const collect = (entries: Array<[string, CheckResult]>) => Object.fromEntries(entries.filter(([, r]) => r.hasError).map(([n, r]) => [n, r.errorMessage]));
  const apply = (name: string, message: unknown) => {
    const next = { ...latestErrors.current };
    if (message) next[name] = message; else delete next[name];
    publish(next);
  };

  const api: FormHandle = {
    get root() { return root.current; },
    check(callback) {
      const data = latest.current;
      let found: Errors;
      if (resolver) {
        const out = resolver(data);
        if (out instanceof Promise) throw new Error('This resolver is async; use checkAsync()');
        found = out;
      } else found = collect(names().map(n => [n, validate(n, data)]));
      publish(found); callback?.(found);
      return !Object.keys(found).length;
    },
    checkForField(name, callback) {
      const result = validate(name, latest.current);
      apply(name, result.hasError ? result.errorMessage : undefined); callback?.(result);
      return !result.hasError;
    },
    async checkAsync() {
      const data = latest.current;
      const found = resolver ? await resolver(data) : collect(await Promise.all(names().map(async n => [n, (await ruleFor(n)?.checkAsync(read(data, n), data)) ?? { hasError: false }] as [string, CheckResult])));
      publish(found);
      return { hasError: !!Object.keys(found).length, formError: found };
    },
    async checkForFieldAsync(name) {
      const result = (await ruleFor(name)?.checkAsync(read(latest.current, name), latest.current)) ?? { hasError: false };
      apply(name, result.hasError ? result.errorMessage : undefined);
      return result;
    },
    cleanErrors(callback) { publish({}); callback?.(); },
    cleanErrorForField(name, callback) { apply(name, undefined); callback?.(); },
    resetErrors() { publish({}); },
    reset() {
      latest.current = formDefaultValue;
      setValue(formDefaultValue); publish({}); onChange?.(formDefaultValue); onReset?.(formDefaultValue);
    },
    submit() { root.current?.requestSubmit(); },
  };
  React.useImperativeHandle(ref, () => api);

  const ctx: FormCtx = {
    value, errors, checkTrigger, errorFromContext, disabled, readOnly, plaintext, labels,
    setField(name, fieldValue, event) {
      const next = nestedField ? setPath(latest.current, name, fieldValue) : { ...latest.current, [name]: fieldValue };
      latest.current = next;
      setValue(next); onChange?.(next, event);
      return next;
    },
    checkField(name, data) {
      if (resolver) {
        Promise.resolve(resolver(data)).then(found => apply(name, found[name]));
        return;
      }
      const result = validate(name, data);
      apply(name, result.hasError ? result.errorMessage : undefined);
    },
    register: (name, rule, label) => {
      if (rule) rules.current.set(name, rule);
      if (label) labels.current[name] = label;
      return () => { rules.current.delete(name); delete labels.current[name]; };
    },
  };

  return (
    <FormContext.Provider value={ctx}>
      <As noValidate {...rest} ref={root} className={cx(classPrefix ?? 'pg-form', `pg-form-${layout}`, { 'pg-form-fluid': fluid }, className)}
        onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          if (disabled || readOnly || plaintext) return;
          if (resolver) { api.checkAsync().then(r => !r.hasError && onSubmit?.(latest.current, e)); return; }
          if (api.check()) onSubmit?.(latest.current, e);
        }}
        onReset={(e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); api.reset(); }}>
        {children}
      </As>
    </FormContext.Provider>
  );
});

/* Group, label, help, error */
export interface FormGroupProps extends BaseProps {
  /** Id of the control. */ controlId?: string }
export const FormGroup = React.forwardRef<HTMLDivElement, FormGroupProps>(function FormGroup(
  { as: As = 'div', classPrefix, className, controlId, ...rest }, ref,
) {
  const auto = React.useId();
  const [parts, setParts] = React.useState({ label: false, help: false });
  const [name, setName] = React.useState<string>();
  const register = React.useCallback((part: 'label' | 'help', on: boolean) => setParts(p => ({ ...p, [part]: on })), []);
  return (
    <GroupContext.Provider value={{ controlId: controlId ?? auto, register, hasLabel: parts.label, hasHelp: parts.help, name, setName }}>
      <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-form-group', className)} />
    </GroupContext.Provider>
  );
});
export const FormControlLabel = React.forwardRef<HTMLLabelElement, BaseProps<HTMLLabelElement> & {
  /** Id of the control it labels. */ htmlFor?: string }>(function FormControlLabel(
  { as: As = 'label', classPrefix, className, htmlFor, children, ...rest }, ref,
) {
  const group = React.useContext(GroupContext);
  const form = React.useContext(FormContext);
  React.useEffect(() => { group?.register('label', true); return () => group?.register('label', false); }, [group?.register]);
  React.useEffect(() => { if (group?.name && form) form.labels.current[group.name] = textOf(children); });
  return <As id={group && `${group.controlId}-label`} htmlFor={htmlFor ?? group?.controlId} {...rest} ref={ref} className={cx(classPrefix ?? 'pg-form-label', className)}>{children}</As>;
});
export const FormHelpText = React.forwardRef<HTMLSpanElement, BaseProps<HTMLSpanElement> & {
  /** Shows the help behind an icon. */ tooltip?: boolean }>(function FormHelpText(
  { as: As = 'span', classPrefix, className, tooltip, ...rest }, ref,
) {
  const group = React.useContext(GroupContext);
  React.useEffect(() => { group?.register('help', true); return () => group?.register('help', false); }, [group?.register]);
  return <As id={group && `${group.controlId}-help`} {...rest} ref={ref} className={cx(classPrefix ?? 'pg-form-help', { 'pg-form-help-tooltip': tooltip }, className)} />;
});
export type ErrorPlacement = 'topStart' | 'topEnd' | 'bottomStart' | 'bottomEnd' | 'leftStart' | 'leftEnd' | 'rightStart' | 'rightEnd';
export const FormErrorMessage = React.forwardRef<HTMLDivElement, BaseProps & {
  /** Whether the message shows. */ show?: boolean;
  /** Where it appears. */ placement?: ErrorPlacement }>(function FormErrorMessage(
  { as: As = 'div', classPrefix, className, show, placement = 'bottomStart', ...rest }, ref,
) {
  if (!show) return null;
  return <As role="alert" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-form-error', `pg-form-error-${placement}`, className)} />;
});

/* Control */
export interface FormControlProps {
  /** Field name. */
  name: string;
  /** Input component receiving `value` and `onChange`. */
  accepter?: React.ElementType;
  /** Current values. */
  value?: any;
  /** When fields are validated. */
  checkTrigger?: CheckTrigger;
  /** Waits for async rules. */
  checkAsync?: boolean;
  /** Message to show instead of the schema's. */
  errorMessage?: React.ReactNode;
  /** Where the message appears. */
  errorPlacement?: ErrorPlacement;
  /** Blocks input. */
  disabled?: boolean;
  /** Shows the value without allowing changes. */ readOnly?: boolean;
  /** Shows the value as plain text. */ plaintext?: boolean;
  /** Clears the value when the field is removed. */
  shouldResetWithUnmount?: boolean;
  /** Validation rule for this field alone. */
  rule?: Type;
  /** Called with the new value. */
  onChange?: (value: any, ...args: any[]) => void;
  /** Called when focus leaves. */
  onBlur?: (event: React.FocusEvent) => void;
  [prop: string]: any;
}
export const FormControl = React.forwardRef<HTMLElement, FormControlProps>(function FormControl(
  { name, accepter: Accepter = Input, value: own, checkTrigger, checkAsync: _a, errorMessage, errorPlacement = 'bottomStart', disabled, readOnly, plaintext, shouldResetWithUnmount, rule, onChange, onBlur, ...rest }, ref,
) {
  const form = React.useContext(FormContext);
  if (!form) throw new Error('Form.Control must be used inside <Form>');
  const group = React.useContext(GroupContext);
  const trigger = checkTrigger ?? form.checkTrigger;
  const current = own ?? (name.includes('.') ? getPath(form.value, name) ?? form.value[name] : form.value[name]);
  React.useEffect(() => form.register(name, rule), [name, rule]);
  React.useEffect(() => { group?.setName(name); }, [name, group?.setName]);
  const reset = useEvent(() => { if (shouldResetWithUnmount) form.setField(name, undefined); });
  React.useEffect(() => () => reset(), [reset]);
  const error = errorMessage ?? (form.errorFromContext ? form.errors[name] : undefined);
  const errorId = `${group?.controlId ?? name}-error`;
  const text = Accepter === Input || (Accepter as {
  /** Name shown in React tools. */ displayName?: string }).displayName === 'Textarea';
  return (
    <div className="pg-form-control">
      <Accepter
        id={group?.controlId}
        aria-labelledby={group?.hasLabel ? `${group.controlId}-label` : undefined}
        aria-describedby={cx(group?.hasHelp && `${group!.controlId}-help`, !!error && errorId) || undefined}
        aria-invalid={error ? true : undefined}
        {...rest}
        ref={ref}
        name={name}
        disabled={disabled ?? form.disabled}
        readOnly={readOnly ?? form.readOnly}
        plaintext={plaintext ?? form.plaintext}
        value={current ?? (text ? '' : null)}
        onChange={(next: any, ...args: any[]) => {
          const event = args.find(a => a && typeof a === 'object' && 'target' in a);
          const data = form.setField(name, next, event);
          if (trigger === 'change') form.checkField(name, data);
          onChange?.(next, ...args);
        }}
        onBlur={(e: React.FocusEvent) => { onBlur?.(e); if (trigger === 'blur') form.checkField(name, form.value); }}
      />
      {error ? <FormErrorMessage show id={errorId} placement={errorPlacement}>{error}</FormErrorMessage> : null}
    </div>
  );
});

export interface FormErrorSummaryProps extends BaseProps<HTMLDivElement, 'onSelect'> {
  /** Heading above the list. */
  header?: React.ReactNode;
  /** The errors to list. */
  items?: Array<{
  /** Field name. */ name: string;
  /** Field label. */ label?: React.ReactNode;
  /** Error text. */ message: React.ReactNode;
  /** Id of the control. */ controlId?: string }>;
  /** Called when an item is picked. */
  onSelect?: (item: NonNullable<FormErrorSummaryProps['items']>[number], event: React.MouseEvent) => void;
}
export const FormErrorSummary = React.forwardRef<HTMLDivElement, FormErrorSummaryProps>(function FormErrorSummary(
  { as: As = 'div', classPrefix, className, header = 'Please fix the following', items, onSelect, tabIndex = -1, ...rest }, ref,
) {
  const form = React.useContext(FormContext);
  const list = items ?? Object.entries(form?.errors ?? {}).map(([name, message]) => ({ name, label: form?.labels.current[name] || name, message: message as React.ReactNode, controlId: undefined }));
  if (!list.length) return null;
  return (
    <As role="alert" {...rest} ref={ref} tabIndex={tabIndex} className={cx(classPrefix ?? 'pg-message pg-message-error', className)}>
      <div className="pg-message-content">
        <div className="pg-message-header">{header}</div>
        <ul>{list.map(item => (
          <li key={item.name}><Button appearance="link" onClick={e => {
            onSelect?.(item, e);
            const root = (e.currentTarget as HTMLElement).closest('form');
            (root?.querySelector<HTMLElement>(`#${CSS.escape(item.controlId ?? '')}`) ?? root?.querySelector<HTMLElement>(`[name="${item.name}"]`))?.focus();
          }}>{item.label ?? item.name}: {item.message}</Button></li>
        ))}</ul>
      </div>
    </As>
  );
});

export const FormStack = React.forwardRef<HTMLDivElement, BaseProps & {
  /** How fields are arranged. */ layout?: FormProps['layout'];
  /** Fields fill the width. */ fluid?: boolean;
  /** Gap between fields. */ spacing?: number }>(function FormStack(
  { as: As = 'div', classPrefix, className, layout = 'vertical', fluid, spacing = 18, style, ...rest }, ref,
) {
  return <As {...rest} ref={ref} style={{ gap: spacing, ...style }} className={cx(classPrefix ?? 'pg-form-stack', `pg-form-${layout}`, { 'pg-form-fluid': fluid }, className)} />;
});

export function useFormControl<V = any>(name: string, options: {
  /** Current values. */ value?: V;
  /** When fields are validated. */ checkTrigger?: CheckTrigger;
  /** Validation rule for this field alone. */ rule?: Type } = {}) {
  const form = React.useContext(FormContext);
  if (!form) throw new Error('useFormControl must be used inside <Form>');
  React.useEffect(() => form.register(name, options.rule), [name, options.rule]);
  const trigger = options.checkTrigger ?? form.checkTrigger;
  return {
    value: (options.value ?? form.value[name]) as V,
    error: form.errors[name] as React.ReactNode,
    disabled: form.disabled, readOnly: form.readOnly, plaintext: form.plaintext,
    onChange: (value: V, event?: React.SyntheticEvent) => { const data = form.setField(name, value, event); if (trigger === 'change') form.checkField(name, data); },
    onBlur: () => { if (trigger === 'blur') form.checkField(name, form.value); },
  };
}

export const Form = Object.assign(BaseForm, {
  Stack: FormStack, Group: FormGroup, Control: FormControl,
  Label: FormControlLabel, ControlLabel: FormControlLabel,
  HelpText: FormHelpText, Text: FormHelpText,
  ErrorMessage: FormErrorMessage, ErrorSummary: FormErrorSummary,
});
