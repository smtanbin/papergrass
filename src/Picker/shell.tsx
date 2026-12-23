import * as React from 'react';
import { cx, Placement, Size, useControlled, useEvent } from '../internal/utils';
import { Popup } from '../internal/popup';
import { ChevronDown, CloseIcon, SearchIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { InputGroupContext } from '../Input';
import type { Locale } from '../internal/i18n';

/** Props shared by every popup picker. */
export interface PickerBaseProps {
  /** Element id. */
  id?: string;
  /** Field name. */ name?: string;
  /** Extra CSS class. */ className?: string;
  /** Inline styles. */ style?: React.CSSProperties;
  /** Replaces the base CSS class. */
  classPrefix?: string;
  /** Text shown while empty. */
  placeholder?: React.ReactNode;
  /** Blocks input. */
  disabled?: boolean;
  /** Shows the value without allowing changes. */ readOnly?: boolean;
  /** Shows the value as plain text. */ plaintext?: boolean;
  /** Fill the parent width. */
  block?: boolean;
  /** Shows a clear button. */
  cleanable?: boolean;
  /** Shows a spinner. */ loading?: boolean;
  /** Control size. */
  size?: 'xs' | Size;
  /** Look of the field. */
  appearance?: 'default' | 'subtle';
  /** Side the popup opens on. */
  placement?: Placement;
  /** Where the popup is mounted. */
  container?: HTMLElement | (() => HTMLElement);
  /** Opens the popup. */
  open?: boolean;
  /** Starts open (uncontrolled). */ defaultOpen?: boolean;
  /** Text shown inside the field, before the value. */
  label?: React.ReactNode;
  /** Element or component for the field. */
  toggleAs?: React.ElementType;
  /** Icon component for the arrow. */
  caretAs?: React.ElementType;
  /** Extra CSS class for the popup. */
  popupClassName?: string;
  /** Styles for the popup. */ popupStyle?: React.CSSProperties;
  /** Popup is at least as wide as the field. */ popupAutoWidth?: boolean;
  /** Extra content under the popup body. */
  renderExtraFooter?: () => React.ReactNode;
  /** Texts to use instead of the provider's. */
  locale?: Partial<Locale>;
  /** Called when the popup opens. */
  onOpen?: () => void;
  /** Called when the popup closes. */ onClose?: () => void;
  /** Called when the field is cleared. */
  onClean?: (event: React.MouseEvent) => void;
  /** Screen reader name. */
  'aria-label'?: string;
  /** Id of the element naming the field. */ 'aria-labelledby'?: string;
  /** Id of the element describing it. */ 'aria-describedby'?: string;
  /** Marks the value as wrong. */ 'aria-invalid'?: boolean;
  /** Called when focus leaves. */
  onBlur?: React.FocusEventHandler;
}
export interface PickerHandle {
  /** Opens the popup. */ open: () => void;
  /** Closes the popup. */ close: () => void;
  /** The field element. */ target: HTMLElement | null }

interface ShellProps extends PickerBaseProps {
  /** Text shown in the toggle; null shows the placeholder. */
  display: React.ReactNode;
  /** A value is chosen. */
  hasValue: boolean;
  /** Clears the value. */
  onClear?: (event: React.MouseEvent) => void;
  /** Kind of popup, for screen readers. */
  haspopup?: 'listbox' | 'tree' | 'dialog';
  /** Handles keys on the field. */
  onToggleKey?: (event: React.KeyboardEvent) => void;
  /** Icon at the end of the field. */
  caret?: React.ReactNode;
  /** Renders the popup content. */
  popup: (api: {
  /** Closes the popup. */ close: () => void;
  /** Element id. */ id: string }) => React.ReactNode;
}

export const PickerShell = React.forwardRef<PickerHandle, ShellProps>(function PickerShell(
  { id, name: _n, className, style, classPrefix, placeholder, disabled, readOnly, plaintext, block, cleanable = true, loading, size = 'md', appearance = 'default', placement = 'bottomStart', container, open, defaultOpen = false, label, toggleAs: Toggle = 'div', caretAs: Caret, popupClassName, popupStyle, popupAutoWidth = true, renderExtraFooter, locale: override, onOpen, onClose, onClean, display, hasValue, onClear, haspopup = 'listbox', onToggleKey, caret, popup, onBlur, ...aria }, ref,
) {
  const { locale } = useCustom();
  const words = { ...locale, ...override };
  const group = React.useContext(InputGroupContext);
  const off = disabled || group.disabled;
  const [shown, setShown] = useControlled(open, defaultOpen);
  const anchor = React.useRef<HTMLDivElement>(null);
  const toggle = React.useRef<HTMLElement>(null);
  const auto = React.useId();
  const popupId = `${auto}-popup`;
  const set = useEvent((next: boolean) => {
    if (next === shown || (next && (off || readOnly || loading))) return;
    setShown(next); (next ? onOpen : onClose)?.();
  });
  const close = useEvent(() => { set(false); toggle.current?.focus(); });
  React.useImperativeHandle(ref, () => ({ open: () => set(true), close: () => set(false), get target() { return toggle.current; } }), [set]);
  if (plaintext) return <span className="pg-plaintext" id={id}>{hasValue ? display : '-'}</span>;
  return (
    <div ref={anchor} className={cx(classPrefix ?? 'pg-picker', `pg-picker-${appearance}`, `pg-size-${size}`, { 'pg-block': block, 'pg-disabled': off, 'pg-open': shown, 'pg-has-value': hasValue }, className)} style={style} data-picker="">
      <Toggle ref={toggle} id={id} role="combobox" tabIndex={off ? -1 : 0} aria-haspopup={haspopup} aria-expanded={shown} aria-controls={shown ? popupId : undefined}
        aria-disabled={off || undefined} aria-readonly={readOnly || undefined} {...aria} onBlur={onBlur} className="pg-picker-toggle"
        onClick={() => set(!shown)}
        onKeyDown={(e: React.KeyboardEvent) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); if (!shown) return set(true); }
          if (e.key === 'Tab') return set(false);
          onToggleKey?.(e);
        }}>
        {label && <span className="pg-picker-label">{label}:</span>}
        <span className={cx('pg-picker-value', { 'pg-muted': !hasValue })}>{hasValue ? display : placeholder ?? words.placeholder}</span>
      </Toggle>
      {cleanable && hasValue && !off && !readOnly && (
        <button type="button" className="pg-close" aria-label={words.clear} onClick={e => { onClear?.(e); onClean?.(e); }}><CloseIcon /></button>
      )}
      <span className="pg-picker-caret" aria-hidden="true">{loading ? <span className="pg-spinner" /> : Caret ? <Caret /> : caret ?? <ChevronDown />}</span>
      <Popup anchor={anchor} open={shown} placement={placement} container={container} matchWidth={popupAutoWidth} onDismiss={reason => (reason === 'escape' ? close() : set(false))}
        className={cx('pg-picker-popup pg-glass', popupClassName)} style={popupStyle} id={popupId}>
        {popup({ close, id: popupId })}
        {renderExtraFooter && <div className="pg-picker-footer">{renderExtraFooter()}</div>}
      </Popup>
    </div>
  );
});

export function SearchBox({ value, onChange, onKeyDown, placeholder, activeId, listId }: {
  /** Current value. */ value: string;
  /** Called with the new value. */ onChange: (v: string, e: React.ChangeEvent) => void;
  /** Called on key presses. */ onKeyDown?: React.KeyboardEventHandler;
  /** Text shown while empty. */ placeholder: string;
  /** Id of the highlighted item. */ activeId?: string;
  /** Id of the list. */ listId?: string }) {
  return (
    <div className="pg-picker-search">
      <SearchIcon />
      <input autoFocus aria-label={placeholder} placeholder={placeholder} value={value} aria-activedescendant={activeId} aria-controls={listId} onChange={e => onChange(e.target.value, e)} onKeyDown={onKeyDown} />
    </div>
  );
}
