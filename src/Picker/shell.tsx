import * as React from 'react';
import { cx, Placement, Size, useControlled, useEvent } from '../internal/utils';
import { Popup } from '../internal/popup';
import { ChevronDown, CloseIcon, SearchIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { InputGroupContext } from '../Input';
import type { Locale } from '../internal/i18n';

/** Props shared by every popup picker. */
export interface PickerBaseProps {
  id?: string; name?: string; className?: string; style?: React.CSSProperties;
  classPrefix?: string;
  placeholder?: React.ReactNode;
  disabled?: boolean; readOnly?: boolean; plaintext?: boolean;
  /** Fill the parent width. */
  block?: boolean;
  cleanable?: boolean; loading?: boolean;
  size?: 'xs' | Size;
  appearance?: 'default' | 'subtle';
  placement?: Placement;
  container?: HTMLElement | (() => HTMLElement);
  open?: boolean; defaultOpen?: boolean;
  label?: React.ReactNode;
  toggleAs?: React.ElementType;
  caretAs?: React.ElementType;
  popupClassName?: string; popupStyle?: React.CSSProperties; popupAutoWidth?: boolean;
  /** Extra content under the popup body. */
  renderExtraFooter?: () => React.ReactNode;
  locale?: Partial<Locale>;
  onOpen?: () => void; onClose?: () => void;
  onClean?: (event: React.MouseEvent) => void;
  'aria-label'?: string; 'aria-labelledby'?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean;
  onBlur?: React.FocusEventHandler;
}
export interface PickerHandle { open: () => void; close: () => void; target: HTMLElement | null }

interface ShellProps extends PickerBaseProps {
  /** Text shown in the toggle; null shows the placeholder. */
  display: React.ReactNode;
  hasValue: boolean;
  onClear?: (event: React.MouseEvent) => void;
  haspopup?: 'listbox' | 'tree' | 'dialog';
  onToggleKey?: (event: React.KeyboardEvent) => void;
  caret?: React.ReactNode;
  popup: (api: { close: () => void; id: string }) => React.ReactNode;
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

export function SearchBox({ value, onChange, onKeyDown, placeholder, activeId, listId }: { value: string; onChange: (v: string, e: React.ChangeEvent) => void; onKeyDown?: React.KeyboardEventHandler; placeholder: string; activeId?: string; listId?: string }) {
  return (
    <div className="pg-picker-search">
      <SearchIcon />
      <input autoFocus aria-label={placeholder} placeholder={placeholder} value={value} aria-activedescendant={activeId} aria-controls={listId} onChange={e => onChange(e.target.value, e)} onKeyDown={onKeyDown} />
    </div>
  );
}
