import * as React from 'react';
import { cx, Color, Size, useControlled, Placement } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { useCustom, useDefaults } from '../CustomProvider';

export interface ButtonProps extends BaseProps<HTMLButtonElement, 'color' | 'onToggle'> {
  /** Visual style. */
  appearance?: 'default' | 'primary' | 'link' | 'subtle' | 'ghost';
  size?: Size;
  color?: Color;
  /** Marks the button as currently selected. */
  active?: boolean;
  /** Stretch to the parent width. */
  block?: boolean;
  disabled?: boolean;
  /** Show a spinner and block clicks. */
  loading?: boolean;
  /** Show the spinner while a promise returned by `onClick` is pending. */
  autoLoading?: boolean;
  onClickError?: (error: unknown) => void;
  /** Turn off the click ripple. */
  ripple?: boolean;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  /** Render as an anchor with this URL. */
  href?: string;
  target?: string;
  type?: 'button' | 'submit' | 'reset';
  /** Id of the form this button belongs to. */
  form?: string;
  name?: string;
  value?: string;
  /** Behave as a two-state toggle button. */
  toggleable?: boolean;
  onToggle?: (active: boolean, event: React.MouseEvent) => void;
}

const GroupContext = React.createContext<{ size?: Size; disabled?: boolean }>({});

export const Button = React.forwardRef<HTMLElement, ButtonProps>(function Button(props, ref) {
  const group = React.useContext(GroupContext);
  const { disableRipple } = useCustom();
  const {
    as, classPrefix, className, appearance = 'default', size = group.size, color, active, block,
    disabled = group.disabled, loading, autoLoading, onClickError, ripple = true, startIcon, endIcon,
    href, type = 'button', toggleable, onToggle, onClick, onPointerDown, children, ...rest
  } = useDefaults('Button', props);
  const [pressed, setPressed] = useControlled<boolean>(toggleable ? active : undefined, false);
  const [pending, setPending] = React.useState(false);
  const isActive = toggleable ? pressed : active;
  const busy = loading || pending;
  const As: React.ElementType = as ?? (href ? 'a' : 'button');

  const click = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || busy) return event.preventDefault();
    if (toggleable) { setPressed(!isActive); onToggle?.(!isActive, event); }
    const result = onClick?.(event) as unknown;
    if (autoLoading && result && typeof (result as Promise<unknown>).then === 'function') {
      setPending(true);
      (result as Promise<unknown>).catch(e => onClickError?.(e)).finally(() => setPending(false));
    }
  };

  const down = (event: React.PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(event);
    if (!ripple || disableRipple || disabled) return;
    const host = event.currentTarget;
    const box = host.getBoundingClientRect();
    const dot = document.createElement('span');
    dot.className = 'pg-ripple';
    dot.style.left = `${event.clientX - box.left}px`;
    dot.style.top = `${event.clientY - box.top}px`;
    host.appendChild(dot);
    setTimeout(() => dot.remove(), 500);
  };

  return (
    <As
      {...rest}
      ref={ref}
      href={href}
      type={As === 'button' ? type : undefined}
      role={As !== 'button' && !href ? 'button' : rest.role}
      disabled={As === 'button' ? disabled || busy : undefined}
      aria-disabled={disabled || undefined}
      aria-busy={busy || undefined}
      aria-pressed={toggleable ? isActive : undefined}
      data-color={color}
      onClick={click}
      onPointerDown={down}
      className={cx(classPrefix ?? 'pg-btn', `pg-btn-${appearance}`, size && `pg-size-${size}`, {
        'pg-active': isActive, 'pg-block': block, 'pg-disabled': disabled, 'pg-loading': busy,
      }, className)}
    >
      {busy && <span className="pg-spinner" aria-hidden="true" />}
      {startIcon && <span className="pg-btn-icon">{startIcon}</span>}
      {children}
      {endIcon && <span className="pg-btn-icon">{endIcon}</span>}
    </As>
  );
});

export interface IconButtonProps extends ButtonProps {
  icon?: React.ReactNode;
  /** Round button. */
  circle?: boolean;
  /** Side the icon sits on when there is also text. */
  placement?: 'left' | 'right' | Placement;
}

export const IconButton = React.forwardRef<HTMLElement, IconButtonProps>(function IconButton(
  { icon, circle, placement = 'left', className, children, ...rest }, ref,
) {
  return (
    <Button {...rest} ref={ref} className={cx('pg-btn-iconbtn', { 'pg-btn-circle': circle, 'pg-btn-textless': children == null }, className)}>
      {placement !== 'right' && <span className="pg-btn-icon">{icon}</span>}
      {children}
      {placement === 'right' && <span className="pg-btn-icon">{icon}</span>}
    </Button>
  );
});

export interface ButtonGroupProps extends BaseProps {
  block?: boolean;
  disabled?: boolean;
  /** Separate buttons with a line. */
  divided?: boolean;
  vertical?: boolean;
  justified?: boolean;
  size?: Size;
}

export const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup(
  { as: As = 'div', classPrefix, className, block, disabled, divided, vertical, justified, size, role = 'group', ...rest }, ref,
) {
  return (
    <GroupContext.Provider value={{ size, disabled }}>
      <As {...rest} ref={ref} role={role} className={cx(classPrefix ?? 'pg-btn-group', {
        'pg-block': block, 'pg-btn-group-vertical': vertical, 'pg-btn-group-justified': justified, 'pg-btn-group-divided': divided,
      }, className)} />
    </GroupContext.Provider>
  );
});

export const ButtonToolbar = React.forwardRef<HTMLDivElement, BaseProps>(function ButtonToolbar(
  { as: As = 'div', classPrefix, className, ...rest }, ref,
) {
  return <As role="toolbar" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-btn-toolbar', className)} />;
});
