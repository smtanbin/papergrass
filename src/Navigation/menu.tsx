import * as React from 'react';
import { cx, Placement, useControlled, useEvent } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { Popup } from '../internal/popup';
import { CheckIcon, ChevronDown, ChevronRight } from '../internal/icons';
import { Button } from '../Button';

export interface MenuCtx {
  /** Key of the current item. */
  activeKey?: unknown;
  /** Chooses an item. */
  select: (eventKey: unknown, event: React.SyntheticEvent) => void;
}
export const MenuContext = React.createContext<MenuCtx | null>(null);

/** Arrow-key movement between the menu items of one list. */
export function menuKeys(e: React.KeyboardEvent<HTMLElement>) {
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(':scope > [role="none"] > [role="menuitem"]:not([aria-disabled="true"]), :scope > [role="menuitem"]:not([aria-disabled="true"])'));
  const i = items.indexOf(document.activeElement as HTMLElement);
  const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
  if (to === undefined || !items.length) return;
  e.preventDefault(); e.stopPropagation();
  items[(to + items.length) % items.length].focus();
}

export interface MenuItemProps extends Omit<BaseProps<HTMLElement, 'onSelect'>, 'role'> {
  /** Identifies the item. */
  eventKey?: unknown;
  /** Marks it as current. */
  active?: boolean;
  /** Blocks input. */ disabled?: boolean;
  /** Icon beside the text. */
  icon?: React.ReactNode;
  /** Keyboard shortcut to display. */
  shortcut?: React.ReactNode;
  /** Text under the title. */
  description?: React.ReactNode;
  /** Link address. */
  href?: string;
  /** Called when an item is chosen. */
  onSelect?: (eventKey: unknown, event: React.SyntheticEvent) => void;
}
export const MenuItem = React.forwardRef<HTMLElement, MenuItemProps>(function MenuItem(
  { as, classPrefix, className, eventKey, active, disabled, icon, shortcut, description, href, onSelect, onClick, children, ...rest }, ref,
) {
  const menu = React.useContext(MenuContext);
  const As: React.ElementType = as ?? (href ? 'a' : 'button');
  const on = active ?? (eventKey !== undefined && menu?.activeKey === eventKey);
  return (
    <As {...rest} ref={ref} role="menuitem" type={As === 'button' ? 'button' : undefined} href={disabled ? undefined : href}
      aria-disabled={disabled || undefined} aria-current={on || undefined} tabIndex={-1}
      className={cx(classPrefix ?? 'pg-menu-item', { 'pg-active': on, 'pg-disabled': disabled }, className)}
      onClick={(e: React.MouseEvent<HTMLElement>) => { if (disabled) return e.preventDefault(); onClick?.(e); onSelect?.(eventKey, e); menu?.select(eventKey, e); }}>
      {icon}<span className="pg-menu-label">{children}{description && <div className="pg-muted">{description}</div>}</span>
      {shortcut && <kbd className="pg-muted">{shortcut}</kbd>}
      {on && <CheckIcon />}
    </As>
  );
});
export const MenuSeparator = React.forwardRef<HTMLDivElement, BaseProps>(function MenuSeparator({ as: As = 'div', classPrefix, className, ...rest }, ref) {
  return <As role="separator" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-menu-separator', className)} />;
});

export interface DropdownProps extends Omit<BaseProps<HTMLDivElement, 'onSelect' | 'onToggle' | 'title'>, 'children'> {
  /** Text on the button. */
  title?: React.ReactNode;
  /** Icon beside the text. */ icon?: React.ReactNode;
  /** Key of the current item. */
  activeKey?: unknown;
  /** Identifies the item. */ eventKey?: unknown;
  /** Whether the popup is open. */
  open?: boolean;
  /** Starts open (uncontrolled). */ defaultOpen?: boolean;
  /** Blocks input. */
  disabled?: boolean;
  /** Hides the arrow. */ noCaret?: boolean;
  /** Side the menu opens on. */
  placement?: Placement;
  /** What opens the menu. */
  trigger?: 'click' | 'hover' | 'contextMenu' | Array<'click' | 'hover' | 'contextMenu'>;
  /** Styles for the menu. */
  menuStyle?: React.CSSProperties;
  /** Element or component for the button. */
  toggleAs?: React.ElementType;
  /** Extra CSS class for the button. */ toggleClassName?: string;
  /** Replaces the button. */
  renderToggle?: (props: Record<string, any>, ref: React.Ref<any>) => React.ReactElement;
  /** Replaces the button content. */
  renderTitle?: (children?: React.ReactNode) => React.ReactNode;
  /** Called when the popup opens. */
  onOpen?: () => void;
  /** Called when the popup closes. */ onClose?: () => void;
  /** Called with the new open state. */
  onToggle?: (open: boolean) => void;
  /** Called when an item is chosen. */
  onSelect?: (eventKey: unknown, event: React.SyntheticEvent) => void;
  /** Menu items. */
  children?: React.ReactNode;
}
const BaseDropdown = React.forwardRef<HTMLDivElement, DropdownProps>(function Dropdown(
  { as: As = 'div', classPrefix, className, title, icon, activeKey, eventKey, open, defaultOpen = false, disabled, noCaret, placement = 'bottomStart', trigger = 'click', menuStyle, toggleAs: Toggle = Button, toggleClassName, renderToggle, renderTitle, onOpen, onClose, onToggle, onSelect, children, ...rest }, ref,
) {
  const parent = React.useContext(MenuContext);
  const [shown, setShown] = useControlled(open, defaultOpen);
  const anchor = React.useRef<HTMLDivElement>(null);
  const menu = React.useRef<HTMLDivElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = React.useId();
  const set = useEvent((next: boolean) => {
    clearTimeout(timer.current);
    if (disabled || next === shown) return;
    setShown(next); onToggle?.(next); (next ? onOpen : onClose)?.();
  });
  const later = () => { timer.current = setTimeout(() => set(false), 150); };
  const has = (t: 'click' | 'hover' | 'contextMenu') => ([] as string[]).concat(trigger).includes(t);
  const sub = !!parent;
  const hover = has('hover') || sub;
  const focusFirst = () => setTimeout(() => menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus());
  const props = {
    id: `${id}-toggle`, 'aria-haspopup': 'menu' as const, 'aria-expanded': shown, 'aria-controls': shown ? id : undefined, disabled,
    onClick: (e: React.MouseEvent) => { if (!has('click') && !sub && e.detail) return; set(!shown); if (!shown && !e.detail) focusFirst(); },
    onContextMenu: has('contextMenu') ? (e: React.MouseEvent) => { e.preventDefault(); set(true); } : undefined,
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'ArrowDown' || (sub && e.key === 'ArrowRight')) { e.preventDefault(); set(true); focusFirst(); } },
  };
  const label = <>{icon}{renderTitle ? renderTitle(title) : title}{!noCaret && (sub ? <ChevronRight /> : <ChevronDown />)}</>;
  return (
    <As {...rest} ref={ref} role={sub ? 'none' : undefined} className={cx(classPrefix ?? 'pg-dropdown', className)}
      onMouseEnter={hover ? () => set(true) : undefined} onMouseLeave={hover ? later : undefined}>
      <div ref={anchor} role="none" className="pg-dropdown-anchor">
        {renderToggle ? renderToggle(props, null)
          : sub ? <button type="button" role="menuitem" tabIndex={-1} {...props} className={cx('pg-menu-item', toggleClassName)}>{label}</button>
          : <Toggle {...props} className={toggleClassName}>{label}</Toggle>}
      </div>
      <Popup anchor={anchor} open={shown} placement={sub ? 'rightStart' : placement} popupRef={menu} within={[menu]}
        onDismiss={() => set(false)} onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={hover ? later : undefined}
        onMouseDown={e => e.stopPropagation()}>
        <MenuContext.Provider value={{ activeKey: activeKey ?? parent?.activeKey, select: (key, e) => { onSelect?.(key, e); parent?.select(key, e); set(false); } }}>
          <div id={id} role="menu" aria-labelledby={`${id}-toggle`} className="pg-menu pg-glass" style={menuStyle} onKeyDown={menuKeys}>{children}</div>
        </MenuContext.Provider>
      </Popup>
    </As>
  );
});
export const Dropdown = Object.assign(BaseDropdown, { Item: MenuItem, Menu: BaseDropdown, Separator: MenuSeparator });

export interface MenuProps extends Omit<BaseProps<HTMLDivElement, 'onSelect'>, 'role'> {
  /** Key of the current item. */
  activeKey?: unknown;
  /** Called when an item is chosen. */
  onSelect?: (eventKey: unknown, event: React.SyntheticEvent) => void;
}
const BaseMenu = React.forwardRef<HTMLDivElement, MenuProps>(function Menu({ as: As = 'div', classPrefix, className, activeKey, onSelect, ...rest }, ref) {
  return (
    <MenuContext.Provider value={{ activeKey, select: (k, e) => onSelect?.(k, e) }}>
      <As {...rest} ref={ref} role="menu" tabIndex={0} onKeyDown={menuKeys} className={cx(classPrefix ?? 'pg-menu', 'pg-menu-inline', className)} />
    </MenuContext.Provider>
  );
});
export const Menu = Object.assign(BaseMenu, { Item: MenuItem, Separator: MenuSeparator });
