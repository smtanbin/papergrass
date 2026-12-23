import * as React from 'react';
import { cx, clamp, useControlled, useEvent, mergeRefs, toCss } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { CloseIcon, SearchIcon } from '../internal/icons';
import { Modal, ModalProps } from '../Overlay';
import { useCustom } from '../CustomProvider';

/* Affix */
export interface AffixProps extends BaseProps<HTMLDivElement, 'onChange'> {
  /** Stop affixing once this element scrolls past. */
  container?: HTMLElement | (() => HTMLElement | null);
  /** Distance from the top of the window. */
  top?: number;
  /** Called when it starts or stops sticking. */
  onChange?: (affixed: boolean) => void;
  /** Called with the position as the page scrolls. */
  onOffsetChange?: (offset: DOMRect) => void;
}
export const Affix = React.forwardRef<HTMLDivElement, AffixProps>(function Affix(
  { as: As = 'div', classPrefix, className, container, top = 0, onChange, onOffsetChange, children, ...rest }, ref,
) {
  const host = React.useRef<HTMLDivElement>(null);
  const [box, setBox] = React.useState<{
  /** Width. */ width: number;
  /** Height. */ height: number;
  /** Distance from the left. */ left: number;
  /** Distance from the top of the window. */ top: number } | null>(null);
  const was = React.useRef(false);
  const update = useEvent(() => {
    if (!host.current) return;
    const rect = host.current.getBoundingClientRect();
    onOffsetChange?.(rect);
    const limit = typeof container === 'function' ? container() : container;
    const bottom = limit?.getBoundingClientRect().bottom ?? Infinity;
    const fixed = rect.top <= top && bottom > top;
    if (fixed !== was.current) { was.current = fixed; onChange?.(fixed); }
    setBox(fixed ? { width: rect.width, height: rect.height, left: rect.left, top: Math.min(top, bottom - rect.height) } : null);
  });
  React.useEffect(() => {
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update, true); window.removeEventListener('resize', update); };
  }, [update]);
  return (
    <As {...rest} ref={mergeRefs(host, ref)} style={{ height: box?.height, ...rest.style }}>
      <div className={cx(classPrefix ?? (box ? 'pg-affix' : undefined), className)} style={box ? { position: 'fixed', top: box.top, left: box.left, width: box.width } : undefined}>{children}</div>
    </As>
  );
});

/* Animation */
export interface TransitionProps {
  /** Shows or hides the content. */
  in?: boolean;
  /** Animate on first mount. */
  transitionAppear?: boolean;
  /** Removes the content once hidden. */
  unmountOnExit?: boolean;
  /** Length of the transition in milliseconds. */
  timeout?: number;
  /** Called once shown. */
  onEntered?: () => void;
  /** Called once hidden. */ onExited?: () => void;
  /** Extra CSS class. */
  className?: string;
  /** Content. */
  children: React.ReactElement;
}
function transition(name: string) {
  return function Transition({ in: show = false, transitionAppear, unmountOnExit, timeout = 300, onEntered, onExited, className, children }: TransitionProps) {
    const [state, setState] = React.useState(show && !transitionAppear ? 'entered' : 'exited');
    const [mounted, setMounted] = React.useState(show || !unmountOnExit);
    const first = React.useRef(true);
    const entered = useEvent(() => onEntered?.());
    const exited = useEvent(() => { onExited?.(); if (unmountOnExit) setMounted(false); });
    React.useEffect(() => {
      const initial = first.current;
      if (initial && !(show && transitionAppear)) return;
      if (show) setMounted(true);
      setState(show ? 'entering' : 'exiting');
      const t = setTimeout(() => { setState(show ? 'entered' : 'exited'); (show ? entered : exited)(); }, timeout);
      return () => clearTimeout(t);
    }, [show, timeout, transitionAppear, entered, exited]);
    React.useEffect(() => { first.current = false; return () => { first.current = true; }; }, []);
    if (!mounted && !show) return null;
    const child = children as React.ReactElement<{
      /** Extra CSS class. */ className?: string;
      /** Inline styles. */ style?: React.CSSProperties;
      /** Hides it from screen readers. */ 'aria-hidden'?: boolean }>;
    return React.cloneElement(child, {
      className: cx(child.props.className, 'pg-anim', `pg-anim-${name}`, `pg-anim-${state}`, className),
      style: { ...child.props.style, transitionDuration: `${timeout}ms` },
      'aria-hidden': state === 'exited' ? true : child.props['aria-hidden'],
    });
  };
}
export const Animation = {
  Transition: transition('fade'),
  Fade: transition('fade'),
  Collapse: transition('collapse'),
  Bounce: transition('bounce'),
  Slide: transition('slide'),
};

/* Splitter */
export interface SplitterProps extends BaseProps<HTMLDivElement, 'onResize'> {
  /** Direction of the split. */
  orientation?: 'horizontal' | 'vertical';
  /** Panel sizes in percent. */
  sizes?: number[];
  /** Starting size of each panel. */ defaultSizes?: number[];
  /** Blocks input. */
  disabled?: boolean;
  /** Pixels moved per arrow key. */
  keyboardStep?: number;
  /** Called when resizing begins. */
  onResizeStart?: (sizes: number[]) => void;
  /** Called while resizing. */
  onResize?: (sizes: number[]) => void;
  /** Called when resizing ends. */
  onResizeEnd?: (sizes: number[]) => void;
}
export interface SplitterPanelProps extends BaseProps {
  /** Starting size. */ defaultSize?: number;
  /** Smallest size. */ minSize?: number;
  /** Largest size. */ maxSize?: number }
function SplitterPanel(_: SplitterPanelProps): null { return null; }
const BaseSplitter = React.forwardRef<HTMLDivElement, SplitterProps>(function Splitter(
  { as: As = 'div', classPrefix, className, orientation = 'horizontal', sizes, defaultSizes, disabled, keyboardStep = 5, onResizeStart, onResize, onResizeEnd, children, ...rest }, ref,
) {
  const panels = React.Children.toArray(children).filter(React.isValidElement) as React.ReactElement<SplitterPanelProps>[];
  const given = panels.map(p => p.props.defaultSize);
  const free = (100 - given.reduce<number>((s, v) => s + (v ?? 0), 0)) / (given.filter(v => v === undefined).length || 1);
  const [list, setList] = useControlled(sizes, defaultSizes ?? given.map(v => v ?? free));
  const root = React.useRef<HTMLDivElement>(null);
  const horizontal = orientation === 'horizontal';
  const apply = (i: number, from: number[], delta: number) => {
    const a = panels[i].props, b = panels[i + 1].props;
    const pair = from[i] + from[i + 1];
    const size = clamp(from[i] + delta, Math.max(a.minSize ?? 0, pair - (b.maxSize ?? 100)), Math.min(a.maxSize ?? 100, pair - (b.minSize ?? 0)));
    const next = [...from];
    next[i] = size; next[i + 1] = pair - size;
    setList(next); onResize?.(next);
    return next;
  };
  const drag = (i: number) => (e: React.PointerEvent) => {
    if (disabled) return;
    e.preventDefault();
    const box = root.current!.getBoundingClientRect();
    const total = horizontal ? box.width : box.height;
    const start = horizontal ? e.clientX : e.clientY;
    const from = list;
    let last = from;
    onResizeStart?.(from);
    const move = (ev: PointerEvent) => {
      const rtl = horizontal && getComputedStyle(root.current!).direction === 'rtl' ? -1 : 1;
      last = apply(i, from, (((horizontal ? ev.clientX : ev.clientY) - start) / total) * 100 * rtl);
    };
    const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); onResizeEnd?.(last); };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
  return (
    <As {...rest} ref={mergeRefs(root, ref)} className={cx(classPrefix ?? 'pg-splitter', `pg-splitter-${orientation}`, className)}>
      {panels.map((panel, i) => {
        const { defaultSize: _d, minSize, maxSize, className: cls, style, ...p } = panel.props;
        return (
          <React.Fragment key={i}>
            <div {...p} className={cx('pg-splitter-panel', cls)} style={{ flexBasis: `${list[i]}%`, ...style }} />
            {i < panels.length - 1 && <div role="separator" tabIndex={disabled ? -1 : 0} aria-orientation={horizontal ? 'vertical' : 'horizontal'} aria-disabled={disabled || undefined}
              aria-valuenow={Math.round(list[i])} aria-valuemin={minSize ?? 0} aria-valuemax={maxSize ?? 100} className="pg-splitter-handle" onPointerDown={drag(i)}
              onKeyDown={e => {
                const step = e.key === (horizontal ? 'ArrowLeft' : 'ArrowUp') ? -keyboardStep : e.key === (horizontal ? 'ArrowRight' : 'ArrowDown') ? keyboardStep : 0;
                if (!step || disabled) return;
                e.preventDefault();
                const next = apply(i, list, step);
                onResizeEnd?.(next);
              }} />}
          </React.Fragment>
        );
      })}
    </As>
  );
});
export const Splitter = Object.assign(BaseSplitter, { Panel: SplitterPanel });

/* CommandPalette */
export interface CommandDataItem {
  /** Current value. */
  value: string | number;
  /** Text shown. */
  label: string;
  /** Extra words that match in search. */
  keywords?: readonly string[];
  /** Heading it is listed under. */
  group?: string;
  /** Second line. */
  description?: React.ReactNode;
  /** Icon beside the text. */
  icon?: React.ReactNode;
  /** Keyboard shortcut to display. */
  shortcut?: React.ReactNode;
  /** Blocks input. */
  disabled?: boolean;
}
export interface CommandPaletteProps<T extends CommandDataItem = CommandDataItem> extends Omit<ModalProps, 'as' | 'dialogAs' | 'isDrawer' | 'children' | 'role' | 'onSelect' | 'title' | 'filter'> {
  /** Heading of the dialog. */
  title?: React.ReactNode;
  /** The commands. */
  data: readonly T[];
  /** Starts open (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Key that toggles the palette together with Ctrl or Cmd. */
  hotkey?: string | false;
  /** The search text. */
  searchValue?: string;
  /** Initial search text. */ defaultSearchValue?: string;
  /** Set false when `data` is already filtered, e.g. by a server. */
  filter?: boolean;
  /** Language used to compare text. */
  searchLocale?: string | string[];
  /** Intl.Collator options for matching. */
  collatorOptions?: Intl.CollatorOptions;
  /** Shows a spinner. */
  loading?: boolean;
  /** Closes after a command is chosen. */
  closeOnSelect?: boolean;
  /** Text shown while empty. */
  placeholder?: string;
  /** Extra attributes for the search input. */
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  /** Ref to the search input. */
  inputRef?: React.Ref<HTMLInputElement>;
  /** Content under the list. */
  footer?: React.ReactNode;
  /** Custom content of a command. */
  renderItem?: (item: T) => React.ReactNode;
  /** Shown when nothing matches. */
  renderEmpty?: (query: string) => React.ReactNode;
  /** Shown when search fails. */
  renderError?: (error: Error, retry: () => void) => React.ReactNode;
  /** Called with the search text. */
  onSearch?: (query: string, event: React.ChangeEvent<HTMLInputElement>) => void;
  /** Called when a command is chosen. */
  onSelect?: (value: T['value'], item: T, event: React.SyntheticEvent) => void;
}
export function CommandPalette<T extends CommandDataItem = CommandDataItem>({ title = 'Command palette', data, open, defaultOpen = false, onOpenChange, onOpen, onClose, hotkey = 'k', searchValue, defaultSearchValue = '', filter = true, searchLocale, collatorOptions, loading, closeOnSelect = true, placeholder, inputProps, inputRef, footer, renderItem, renderEmpty, renderError, onSearch, onSelect, size = 560, dialogClassName, closeButton, ...modal }: CommandPaletteProps<T>) {
  const { locale } = useCustom();
  const [shown, setShown] = useControlled(open, defaultOpen);
  const [query, setQuery] = useControlled(searchValue, defaultSearchValue);
  const [index, setIndex] = React.useState(0);
  const [error, setError] = React.useState<Error | null>(null);
  const last = React.useRef<[T, React.SyntheticEvent] | null>(null);
  const id = React.useId();
  const set = useEvent((o: boolean, event?: React.SyntheticEvent) => {
    setShown(o); onOpenChange?.(o);
    if (!o) { setQuery(''); setIndex(0); setError(null); onClose?.(event!); }
  });
  const toggle = useEvent((e: KeyboardEvent) => {
    if (hotkey && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === hotkey) { e.preventDefault(); set(!shown); }
  });
  React.useEffect(() => { document.addEventListener('keydown', toggle); return () => document.removeEventListener('keydown', toggle); }, [toggle]);
  const fold = (s: string) => ((collatorOptions?.sensitivity ?? 'base') === 'base' ? s.normalize('NFD').replace(/\p{M}/gu, '') : s).toLocaleLowerCase(searchLocale);
  const q = fold(query);
  const list = filter ? data.filter(c => [c.label, c.group ?? '', ...(c.keywords ?? [])].some(t => fold(t).includes(q))) : data;
  const run = (item: T | undefined, event: React.SyntheticEvent) => {
    if (!item || item.disabled) return;
    last.current = [item, event];
    try { onSelect?.(item.value, item, event); setError(null); }
    catch (e) { if (!renderError) throw e; setError(e as Error); return; }
    if (closeOnSelect) set(false, event);
  };
  return (
    <Modal {...modal} open={shown} onOpen={onOpen} onClose={e => set(false, e)} size={toCss(size)} closeButton={closeButton} dialogClassName={cx('pg-palette', dialogClassName)}
      aria-label={typeof title === 'string' ? title : 'Command palette'}>
      <div className="pg-palette-search">
        <SearchIcon />
        <input autoFocus {...inputProps} ref={inputRef} role="combobox" aria-expanded="true" aria-controls={id} aria-busy={loading || undefined}
          aria-activedescendant={list[index] ? `${id}-${index}` : undefined} aria-label={locale.search} placeholder={placeholder ?? locale.search} value={query}
          onChange={e => { setQuery(e.target.value); setIndex(0); onSearch?.(e.target.value, e); }}
          onKeyDown={e => {
            inputProps?.onKeyDown?.(e);
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setIndex(i => (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % (list.length || 1)); }
            if (e.key === 'Enter') { e.preventDefault(); run(list[index], e); }
          }} />
        {loading && <span className="pg-spinner" />}
        {closeButton && <button type="button" className="pg-close" aria-label={locale.close} onClick={e => set(false, e)}><CloseIcon /></button>}
      </div>
      {error && renderError ? renderError(error, () => last.current && run(...last.current)) : (
        <div role="listbox" id={id} className="pg-options">
          {list.map((c, i) => (
            <React.Fragment key={c.value}>
              {c.group && c.group !== list[i - 1]?.group && <div className="pg-option-group">{c.group}</div>}
              <div role="option" id={`${id}-${i}`} aria-selected={i === index} aria-disabled={c.disabled || undefined} className={cx('pg-option', { 'pg-focus': i === index, 'pg-disabled': c.disabled })}
                onMouseEnter={() => setIndex(i)} onClick={e => run(c, e)}>
                {renderItem ? renderItem(c) : <>{c.icon}<span className="pg-menu-label">{c.label}{c.description && <div className="pg-muted">{c.description}</div>}</span>{c.shortcut}</>}
              </div>
            </React.Fragment>
          ))}
          {!list.length && !loading && <div className="pg-options-empty">{renderEmpty ? renderEmpty(query) : locale.noResults}</div>}
        </div>
      )}
      {footer && <div className="pg-picker-footer">{footer}</div>}
    </Modal>
  );
}
