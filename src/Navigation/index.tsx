import * as React from 'react';
import { cx, Size, useControlled } from '../internal/utils';
import { BaseProps, createComponent } from '../internal/component';
import { Popup } from '../internal/popup';
import { CheckIcon, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CloseIcon, DotsIcon, MenuIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { Drawer, DrawerProps } from '../Overlay';
import { Dropdown, DropdownProps, MenuContext, MenuItem, MenuItemProps } from './menu';

export * from './menu';

type Select = (eventKey: any, event: React.SyntheticEvent) => void;

/* Nav */
interface NavCtx {
  /** Key of the current item. */ activeKey: unknown;
  /** Chooses an item. */ select: Select }
const NavContext = React.createContext<NavCtx | null>(null);
export interface NavProps extends BaseProps<HTMLElement, 'onSelect'> {
  /** Look. */
  appearance?: 'default' | 'subtle' | 'tabs' | 'pills';
  /** Key of the current item. */
  activeKey?: any;
  /** Current item at first. */ defaultActiveKey?: any;
  /** Reverses the order or side. */
  reversed?: boolean;
  /** Gives items equal widths. */ justified?: boolean;
  /** Stacks the items. */ vertical?: boolean;
  /** Aligns to the end. */ pullRight?: boolean;
  /** Called when an item is chosen. */
  onSelect?: Select;
}
export interface NavItemProps extends MenuItemProps {
  /** Id of the panel the item controls. */ panelId?: string }
const NavItem = React.forwardRef<HTMLElement, NavItemProps>(function NavItem(
  { as, classPrefix, className, eventKey, active, disabled, icon, shortcut, href, panelId, onSelect, onClick, children, ...rest }, ref,
) {
  const nav = React.useContext(NavContext);
  const As: React.ElementType = as ?? (href ? 'a' : 'button');
  const on = active ?? (eventKey !== undefined && nav?.activeKey === eventKey);
  return (
    <As {...rest} ref={ref} type={As === 'button' ? 'button' : undefined} href={disabled ? undefined : href}
      aria-current={on ? 'page' : undefined} aria-disabled={disabled || undefined} aria-controls={panelId}
      className={cx(classPrefix ?? 'pg-nav-item', { 'pg-active': on, 'pg-disabled': disabled }, className)}
      onClick={(e: React.MouseEvent<HTMLElement>) => { if (disabled) return e.preventDefault(); onClick?.(e); onSelect?.(eventKey, e); nav?.select(eventKey, e); }}>
      {icon}{children}
    </As>
  );
});
function NavMenu(props: DropdownProps) {
  const nav = React.useContext(NavContext);
  return <Dropdown toggleClassName="pg-nav-item" activeKey={nav?.activeKey} {...props}
    onSelect={(k, e) => { props.onSelect?.(k, e); nav?.select(k, e); }}
    renderToggle={props.renderToggle ?? (p => <button type="button" {...p} className="pg-nav-item">{props.icon}{props.title}<ChevronDown /></button>)} />;
}
function MegaMenu({ title, children, className }: {
  /** Heading text. */ title?: React.ReactNode;
  /** Content. */ children?: React.ReactNode | ((api: {
  /** Closes it. */ close: () => void }) => React.ReactNode);
  /** Extra CSS class. */ className?: string }) {
  const [open, setOpen] = React.useState(false);
  const anchor = React.useRef<HTMLButtonElement>(null);
  return (
    <>
      <button type="button" ref={anchor} className="pg-nav-item" aria-expanded={open} onClick={() => setOpen(o => !o)}>{title}<ChevronDown /></button>
      <Popup anchor={anchor} open={open} onDismiss={() => setOpen(false)} className={cx('pg-mega pg-glass', className)}>
        {typeof children === 'function' ? children({ close: () => setOpen(false) }) : children}
      </Popup>
    </>
  );
}
const BaseNav = React.forwardRef<HTMLElement, NavProps>(function Nav(
  { as: As = 'nav', classPrefix, className, appearance = 'default', activeKey, defaultActiveKey, reversed, justified, vertical, pullRight, onSelect, ...rest }, ref,
) {
  const [active, setActive] = useControlled<any>(activeKey, defaultActiveKey);
  return (
    <NavContext.Provider value={{ activeKey: active, select: (k, e) => { if (k !== undefined) setActive(k); onSelect?.(k, e); } }}>
      <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-nav', `pg-nav-${appearance}`, { 'pg-nav-reversed': reversed, 'pg-nav-justified': justified, 'pg-nav-vertical': vertical, 'pg-pull-right': pullRight }, className)} />
    </NavContext.Provider>
  );
});
export const Nav = Object.assign(BaseNav, { Item: NavItem, Menu: NavMenu, Dropdown: NavMenu, MegaMenu });

/* Navbar */
interface NavbarCtx {
  /** Whether it is open. */ open: boolean;
  /** Opens or closes it. */ setOpen: (o: boolean) => void }
const NavbarContext = React.createContext<NavbarCtx | null>(null);
export interface NavbarProps extends BaseProps<HTMLElement> {
  /** Look. */
  appearance?: 'default' | 'inverse' | 'subtle';
  /** Whether the phone drawer is open. */
  drawerOpen?: boolean;
  /** Drawer open at first. */ defaultDrawerOpen?: boolean;
  /** Called when the drawer opens or closes. */
  onDrawerOpenChange?: (open: boolean) => void;
}
const BaseNavbar = React.forwardRef<HTMLElement, NavbarProps>(function Navbar(
  { as: As = 'header', classPrefix, className, appearance = 'default', drawerOpen, defaultDrawerOpen = false, onDrawerOpenChange, ...rest }, ref,
) {
  const [open, set] = useControlled(drawerOpen, defaultDrawerOpen);
  return (
    <NavbarContext.Provider value={{ open, setOpen: o => { set(o); onDrawerOpenChange?.(o); } }}>
      <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-navbar', appearance !== 'inverse' && 'pg-glass', `pg-navbar-${appearance}`, className)} />
    </NavbarContext.Provider>
  );
});
const NavbarToggle = React.forwardRef<HTMLButtonElement, BaseProps<HTMLButtonElement> & {
  /** Whether it is open. */ open?: boolean;
  /** Called when the toggle is pressed. */ onToggle?: (open: boolean) => void }>(function NavbarToggle(
  { as: As = 'button', classPrefix, className, open, onToggle, onClick, children, ...rest }, ref,
) {
  const bar = React.useContext(NavbarContext);
  const isOpen = open ?? !!bar?.open;
  return (
    <As type="button" aria-label="Toggle navigation" {...rest} ref={ref} aria-expanded={isOpen} className={cx(classPrefix ?? 'pg-navbar-toggle', 'pg-close', className)}
      onClick={(e: React.MouseEvent<HTMLButtonElement>) => { onClick?.(e); onToggle?.(!isOpen); bar?.setOpen(!isOpen); }}>
      {children ?? (isOpen ? <CloseIcon /> : <MenuIcon />)}
    </As>
  );
});
function NavbarDrawer({ onClose, ...props }: DrawerProps) {
  const bar = React.useContext(NavbarContext);
  return <Drawer placement="left" size="xs" {...props} open={props.open ?? !!bar?.open} onClose={e => { onClose?.(e); bar?.setOpen(false); }} />;
}
export const Navbar = Object.assign(BaseNavbar, {
  Brand: createComponent<{
  /** Link address. */ href?: string }>('NavbarBrand', 'navbar-brand', 'a'),
  Content: createComponent('NavbarContent', 'navbar-content'),
  Toggle: NavbarToggle,
  Drawer: NavbarDrawer,
});

/* Sidenav */
interface SidenavCtx {
  /** Full width, or icons only. */ expanded: boolean;
  /** Open submenus. */ openKeys: unknown[];
  /** Opens or closes a submenu. */ toggleKey: (k: unknown, e: React.MouseEvent) => void;
  /** Key of the current item. */ activeKey: unknown;
  /** Chooses an item. */ select: Select }
const SidenavContext = React.createContext<SidenavCtx | null>(null);
export interface SidenavProps extends BaseProps<HTMLDivElement, 'onSelect'> {
  /** Full width, or icons only. */
  expanded?: boolean;
  /** Look. */
  appearance?: 'default' | 'inverse' | 'subtle';
  /** Submenus open at first. */
  defaultOpenKeys?: any[];
  /** Open submenus. */ openKeys?: any[];
  /** Key of the current item. */
  activeKey?: any;
  /** Current item at first. */ defaultActiveKey?: any;
  /** Called when a submenu opens or closes. */
  onOpenChange?: (openKeys: any[], event: React.MouseEvent) => void;
  /** Called when an item is chosen. */
  onSelect?: Select;
}
const BaseSidenav = React.forwardRef<HTMLDivElement, SidenavProps>(function Sidenav(
  { as: As = 'div', classPrefix, className, expanded = true, appearance = 'default', defaultOpenKeys = [], openKeys, activeKey, defaultActiveKey, onOpenChange, onSelect, ...rest }, ref,
) {
  const [keys, setKeys] = useControlled<any[]>(openKeys, defaultOpenKeys);
  const [active, setActive] = useControlled<any>(activeKey, defaultActiveKey);
  const value: SidenavCtx = {
    expanded, openKeys: keys, activeKey: active,
    toggleKey: (k, e) => { const next = keys.includes(k) ? keys.filter(x => x !== k) : [...keys, k]; setKeys(next); onOpenChange?.(next, e); },
    select: (k, e) => { if (k !== undefined) setActive(k); onSelect?.(k, e); },
  };
  return (
    <SidenavContext.Provider value={value}>
      <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-sidenav', appearance !== 'inverse' && 'pg-glass', `pg-sidenav-${appearance}`, { 'pg-sidenav-collapsed': !expanded }, className)} />
    </SidenavContext.Provider>
  );
});
const SidenavBody = React.forwardRef<HTMLDivElement, BaseProps>(function SidenavBody({ as: As = 'div', classPrefix, className, ...rest }, ref) {
  const side = React.useContext(SidenavContext)!;
  return (
    <NavContext.Provider value={{ activeKey: side?.activeKey, select: (k, e) => side?.select(k, e) }}>
      <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-sidenav-body', className)} />
    </NavContext.Provider>
  );
});
/** Collapsible group inside a Sidenav. */
function SidenavMenu({ eventKey, title, icon, children, disabled }: DropdownProps) {
  const side = React.useContext(SidenavContext)!;
  if (!side.expanded) {
    return <Dropdown placement="rightStart" disabled={disabled} activeKey={side.activeKey} onSelect={side.select} noCaret
      renderToggle={p => <button type="button" {...p} className="pg-nav-item" aria-label={typeof title === 'string' ? title : undefined}>{icon}</button>}>{children}</Dropdown>;
  }
  const open = side.openKeys.includes(eventKey);
  return (
    <div className="pg-sidenav-menu">
      <button type="button" className="pg-nav-item" aria-expanded={open} disabled={disabled} onClick={e => side.toggleKey(eventKey, e)}>
        {icon}<span>{title}</span><ChevronRight className="pg-sidenav-caret" />
      </button>
      {open && <div className="pg-sidenav-children">
        <MenuContext.Provider value={null}>{children}</MenuContext.Provider>
      </div>}
    </div>
  );
}
const SidenavToggle = React.forwardRef<HTMLDivElement, BaseProps<HTMLDivElement, 'onToggle'> & {
  /** Full width, or icons only. */ expanded?: boolean;
  /** Called when the toggle is pressed. */ onToggle?: (expanded: boolean, e: React.MouseEvent) => void }>(function SidenavToggle(
  { as: As = 'div', classPrefix, className, expanded, onToggle, ...rest }, ref,
) {
  const side = React.useContext(SidenavContext);
  const on = expanded ?? side?.expanded ?? true;
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-sidenav-toggle', className)}>
      <button type="button" className="pg-close" aria-label="Toggle sidebar" aria-expanded={on} onClick={(e: React.MouseEvent) => onToggle?.(!on, e)}>{on ? <ChevronLeft /> : <ChevronRight />}</button>
    </As>
  );
});
/** Items inside a Sidenav: `Nav.Item` and these `Dropdown`-like groups. */
export const Sidenav = Object.assign(BaseSidenav, {
  Header: createComponent('SidenavHeader', 'sidenav-header'),
  Body: SidenavBody,
  Footer: createComponent('SidenavFooter', 'sidenav-footer'),
  GroupLabel: createComponent('SidenavGroupLabel', 'sidenav-label'),
  Toggle: SidenavToggle,
  Menu: SidenavMenu,
  Item: NavItem,
});

/* Breadcrumb */
export interface BreadcrumbProps extends BaseProps<HTMLElement> {
  /** Character between crumbs. */
  separator?: React.ReactNode;
  /** Crumbs shown before the middle collapses. */ maxItems?: number;
  /** Shows "…" for skipped entries. */ ellipsis?: React.ReactNode;
  /** Control size. */ size?: Size;
  /** Called when the collapsed part is opened. */
  onExpand?: (event: React.MouseEvent) => void;
}
const BreadcrumbItem = React.forwardRef<HTMLElement, BaseProps<HTMLElement> & {
  /** Marks the current page. */ active?: boolean;
  /** Link address. */ href?: string;
  /** Icon beside the text. */ icon?: React.ReactNode;
  /** Heading text. */ title?: string }>(function BreadcrumbItem(
  { as, classPrefix, className, active, href, icon, children, ...rest }, ref,
) {
  const As: React.ElementType = as ?? (href && !active ? 'a' : 'span');
  return <As {...rest} ref={ref} href={active ? undefined : href} aria-current={active ? 'page' : undefined} className={cx(classPrefix ?? 'pg-crumb', { 'pg-active': active }, className)}>{icon}{children}</As>;
});
const BaseBreadcrumb = React.forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb(
  { as: As = 'nav', classPrefix, className, separator = '/', maxItems = 5, ellipsis = '...', size, onExpand, children, ...rest }, ref,
) {
  const [expanded, setExpanded] = React.useState(false);
  let items = React.Children.toArray(children);
  if (!expanded && items.length > maxItems && items.length > 2) {
    items = [items[0], <button key="more" type="button" className="pg-close" aria-label="Show all" onClick={e => { setExpanded(true); onExpand?.(e); }}>{ellipsis}</button>, items[items.length - 1]];
  }
  return (
    <As aria-label="breadcrumb" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-breadcrumb', size && `pg-size-${size}`, className)}>
      <ol>{items.map((c, i) => <li key={i}>{i > 0 && <span className="pg-crumb-sep" aria-hidden="true">{separator}</span>}{c}</li>)}</ol>
    </As>
  );
});
export const Breadcrumb = Object.assign(BaseBreadcrumb, { Item: BreadcrumbItem });

/* Pagination */
export interface PaginationProps extends BaseProps<HTMLElement, 'onSelect' | 'onChange'> {
  /** Number of items. */
  total?: number;
  /** Items per page. */ limit?: number;
  /** Number of pages, when not using `total`. */ pages?: number;
  /** Current page, from 1. */
  activePage?: number;
  /** Initial page when uncontrolled. */ defaultActivePage?: number;
  /** Most page buttons shown. */
  maxButtons?: number;
  /** Shows the first-page button. */
  first?: boolean;
  /** Shows the last-page button. */ last?: boolean;
  /** Shows the previous button. */ prev?: boolean;
  /** Shows the next button. */ next?: boolean;
  /** Shows "…" for skipped entries. */
  ellipsis?: boolean | React.ReactNode;
  /** Always shows the first and last page numbers. */ boundaryLinks?: boolean;
  /** Blocks input. */
  disabled?: boolean | ((eventKey: number | string) => boolean);
  /** Control size. */
  size?: Size;
  /** Element or component for page links. */
  linkAs?: React.ElementType;
  /** Extra props for page links. */ linkProps?: Record<string, unknown>;
  /** Which controls to show, in order. */
  layout?: Array<'total' | '-' | 'limit' | '|' | 'pager' | 'skip'>;
  /** Choices for items per page. */
  limitOptions?: number[];
  /** Called when an item is chosen. */
  onSelect?: (page: number, event: React.MouseEvent) => void;
  /** Called with the new page. */
  onChangePage?: (page: number) => void;
  /** Called with the new page size. */
  onChangeLimit?: (limit: number) => void;
}
export function pageWindow(active: number, pages: number, max: number) {
  const size = max && max < pages ? max : pages;
  const start = Math.max(1, Math.min(active - Math.floor(size / 2), pages - size + 1));
  return Array.from({ length: size }, (_, i) => start + i);
}
export const Pagination = React.forwardRef<HTMLElement, PaginationProps>(function Pagination(
  { as: As = 'nav', classPrefix, className, total, limit = 30, pages: pageCount, activePage, defaultActivePage = 1, maxButtons = 0, first, last, prev, next, ellipsis, boundaryLinks, disabled, size = 'xs', linkAs: LinkAs = 'button', linkProps, layout = ['pager'], limitOptions = [30, 50, 100], onSelect, onChangePage, onChangeLimit, ...rest }, ref,
) {
  const { locale } = useCustom();
  const [page, setPage] = useControlled(activePage, defaultActivePage);
  const pages = Math.max(1, pageCount ?? (total !== undefined ? Math.ceil(total / limit) : 1));
  const off = (key: number | string) => (typeof disabled === 'function' ? disabled(key) : !!disabled);
  const go = (p: number, e: React.MouseEvent) => { setPage(p); onSelect?.(p, e); onChangePage?.(p); };
  const link = (key: number | string, target: number, content: React.ReactNode, label: string, blocked = false) => (
    <li key={key}>
      <LinkAs type={LinkAs === 'button' ? 'button' : undefined} {...linkProps} aria-label={label} aria-current={key === page ? 'page' : undefined}
        disabled={blocked || off(key)} className={cx('pg-page', { 'pg-active': key === page })} onClick={(e: React.MouseEvent) => !(blocked || off(key)) && go(target, e)}>{content}</LinkAs>
    </li>
  );
  const window_ = pageWindow(page, pages, maxButtons);
  const gapMark = ellipsis === true ? <DotsIcon /> : ellipsis;
  const pager = (
    <ul key="pager" className="pg-pager">
      {first && link('first', 1, <ChevronsLeft />, locale.first, page <= 1)}
      {prev && link('prev', page - 1, <ChevronLeft />, locale.previous, page <= 1)}
      {boundaryLinks && window_[0] > 1 && link(1, 1, 1, '1')}
      {ellipsis && window_[0] > (boundaryLinks ? 2 : 1) && <li className="pg-page" aria-hidden="true">{gapMark}</li>}
      {window_.map(p => link(p, p, p, String(p)))}
      {ellipsis && window_[window_.length - 1] < pages - (boundaryLinks ? 1 : 0) && <li className="pg-page" aria-hidden="true">{gapMark}</li>}
      {boundaryLinks && window_[window_.length - 1] < pages && link(pages, pages, pages, String(pages))}
      {next && link('next', page + 1, <ChevronRight />, locale.next, page >= pages)}
      {last && link('last', pages, <ChevronsRight />, locale.last, page >= pages)}
    </ul>
  );
  const parts = layout.map((item, i) => {
    if (item === 'pager') return pager;
    if (item === 'total') return <span key={i} className="pg-muted">Total: {total}</span>;
    if (item === '-') return <span key={i} style={{ flex: 1 }} />;
    if (item === '|') return <span key={i} className="pg-pagination-bar" />;
    if (item === 'limit') return <select key={i} className="pg-input" aria-label="Rows per page" value={limit} disabled={disabled === true} onChange={e => onChangeLimit?.(+e.target.value)}>{limitOptions.map(n => <option key={n} value={n}>{n} / page</option>)}</select>;
    return <label key={i} className="pg-pagination-skip">Go to <input className="pg-input" type="number" min={1} max={pages} disabled={disabled === true}
      onKeyDown={e => { if (e.key !== 'Enter') return; const p = +e.currentTarget.value; if (p >= 1 && p <= pages) go(p, e as never); }} /></label>;
  });
  return <As aria-label="pagination" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-pagination', `pg-size-${size}`, className)}>{parts}</As>;
});

/* Tabs */
export interface TabsProps extends BaseProps<HTMLDivElement, 'onSelect'> {
  /** Cut-paper look with texture and shadows. On by default; set false for the plain look. */
  paper?: boolean;
  /** Look. */
  appearance?: 'tabs' | 'subtle' | 'pills';
  /** Key of the current item. */
  activeKey?: string | number;
  /** Current item at first. */ defaultActiveKey?: string | number;
  /** Reverses the order or side. */
  reversed?: boolean;
  /** Stacks the items. */ vertical?: boolean;
  /** Called when an item is chosen. */
  onSelect?: Select;
}
export interface TabProps extends Omit<BaseProps, 'title'> {
  /** Identifies the item. */ eventKey: string | number;
  /** Heading text. */ title?: React.ReactNode;
  /** Icon beside the text. */ icon?: React.ReactNode;
  /** Blocks input. */ disabled?: boolean }
function Tab(_: TabProps): null { return null; }
const BaseTabs = React.forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  { as: As = 'div', classPrefix, className, paper = true, appearance = 'tabs', activeKey, defaultActiveKey, reversed, vertical, id, onSelect, children, ...rest }, ref,
) {
  const auto = React.useId();
  const base = id ?? auto;
  const tabs = React.Children.toArray(children).filter(React.isValidElement) as React.ReactElement<TabProps>[];
  const [active, setActive] = useControlled(activeKey, defaultActiveKey ?? tabs[0]?.props.eventKey);
  const key = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
    const next = buttons[(buttons.indexOf(document.activeElement as HTMLButtonElement) + step + buttons.length) % buttons.length];
    next?.focus(); next?.click();
  };
  return (
    <As {...rest} ref={ref} id={id} className={cx(classPrefix ?? 'pg-tabs', `pg-nav-${appearance}`, { 'pg-paper': paper, 'pg-tabs-reversed': reversed, 'pg-tabs-vertical': vertical }, className)}>
      <div role="tablist" className={cx('pg-nav', { 'pg-nav-vertical': vertical })} aria-orientation={vertical ? 'vertical' : 'horizontal'} onKeyDown={key}>
        {tabs.map(t => {
          const { eventKey, title, icon, disabled } = t.props;
          const on = eventKey === active;
          return <button key={eventKey} type="button" role="tab" id={`${base}-tab-${eventKey}`} aria-selected={on} aria-controls={`${base}-panel-${eventKey}`} tabIndex={on ? 0 : -1} disabled={disabled}
            className={cx('pg-nav-item', { 'pg-active': on })} onClick={e => { setActive(eventKey); onSelect?.(eventKey, e); }}>{icon}{title}</button>;
        })}
      </div>
      {tabs.map(t => {
        const { eventKey, title: _t, icon: _i, disabled: _d, className: cls, children: body, ...panel } = t.props;
        return eventKey === active && <div {...panel} key={eventKey} role="tabpanel" id={`${base}-panel-${eventKey}`} aria-labelledby={`${base}-tab-${eventKey}`} className={cx('pg-tab-panel', cls)}>{body}</div>;
      })}
    </As>
  );
});
export const Tabs = Object.assign(BaseTabs, { Tab });

/* Steps */
export type StepStatus = 'finish' | 'wait' | 'process' | 'error';
export interface StepItemProps extends BaseProps<HTMLLIElement, 'title'> {
  /** Heading text. */ title?: React.ReactNode;
  /** Text under the title. */ description?: React.ReactNode;
  /** Icon beside the text. */ icon?: React.ReactNode;
  /** State of the step. */ status?: StepStatus;
  /** Number shown in the marker. */ stepNumber?: number }
const StepItem = React.forwardRef<HTMLLIElement, StepItemProps>(function StepItem(
  { as: As = 'li', classPrefix, className, title, description, icon, status = 'wait', stepNumber = 1, ...rest }, ref,
) {
  return (
    <As {...rest} ref={ref} aria-current={status === 'process' ? 'step' : undefined} className={cx(classPrefix ?? 'pg-step', `pg-step-${status}`, className)}>
      <span className="pg-step-dot">{icon ?? (status === 'finish' ? <CheckIcon /> : status === 'error' ? <CloseIcon /> : stepNumber)}</span>
      <div><div className="pg-step-title">{title}</div>{description && <div className="pg-muted">{description}</div>}</div>
    </As>
  );
});
export interface StepsProps extends BaseProps<HTMLOListElement> {
  /** Stacks the items. */ vertical?: boolean;
  /** Smaller markers and text. */ small?: boolean;
  /** Current step, from 0. */ current?: number;
  /** State of the current step. */ currentStatus?: StepStatus }
const BaseSteps = React.forwardRef<HTMLOListElement, StepsProps>(function Steps(
  { as: As = 'ol', classPrefix, className, vertical, small, current = 0, currentStatus = 'process', children, ...rest }, ref,
) {
  const items = React.Children.toArray(children).filter(React.isValidElement) as React.ReactElement<StepItemProps>[];
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-steps', { 'pg-steps-vertical': vertical, 'pg-steps-small': small }, className)}>
      {items.map((c, i) => React.cloneElement(c, { stepNumber: i + 1, status: c.props.status ?? (i < current ? 'finish' : i === current ? currentStatus : 'wait') }))}
    </As>
  );
});
export const Steps = Object.assign(BaseSteps, { Item: StepItem });
