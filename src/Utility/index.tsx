import * as React from 'react';
import { cx, clamp, useControlled, useEvent, mergeRefs, toCss } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { SearchIcon } from '../internal/icons';
import { Modal } from '../Overlay';
import { useCustom } from '../CustomProvider';

/* Affix */
export interface AffixProps extends BaseProps<HTMLDivElement, 'onChange'> {
  /** Stop affixing once this element scrolls past. */
  container?: HTMLElement | (() => HTMLElement | null);
  top?: number;
  onChange?: (affixed: boolean) => void;
  onOffsetChange?: (offset: DOMRect) => void;
}
export const Affix = React.forwardRef<HTMLDivElement, AffixProps>(function Affix(
  { as: As = 'div', classPrefix, className, container, top = 0, onChange, onOffsetChange, children, ...rest }, ref,
) {
  const host = React.useRef<HTMLDivElement>(null);
  const [box, setBox] = React.useState<{ width: number; height: number; left: number; top: number } | null>(null);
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
  in?: boolean;
  /** Animate on first mount. */
  transitionAppear?: boolean;
  unmountOnExit?: boolean;
  timeout?: number;
  onEntered?: () => void; onExited?: () => void;
  className?: string;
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
    const child = children as React.ReactElement<{ className?: string; style?: React.CSSProperties; 'aria-hidden'?: boolean }>;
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
  orientation?: 'horizontal' | 'vertical';
  /** Panel sizes in percent. */
  sizes?: number[]; defaultSizes?: number[];
  disabled?: boolean;
  keyboardStep?: number;
  onResizeStart?: (sizes: number[]) => void;
  onResize?: (sizes: number[]) => void;
  onResizeEnd?: (sizes: number[]) => void;
}
export interface SplitterPanelProps extends BaseProps { defaultSize?: number; minSize?: number; maxSize?: number }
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
export interface Command { id: string; label: string; group?: string; keywords?: string[]; icon?: React.ReactNode; shortcut?: React.ReactNode; disabled?: boolean; onRun?: () => void }
export interface CommandPaletteProps {
  open?: boolean; defaultOpen?: boolean;
  commands: Command[];
  /** Key that toggles the palette together with Ctrl or Cmd. */
  hotkey?: string | false;
  placeholder?: string;
  width?: number | string;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (command: Command) => void;
}
export function CommandPalette({ open, defaultOpen = false, commands, hotkey = 'k', placeholder, width = 560, onOpenChange, onSelect }: CommandPaletteProps) {
  const { locale } = useCustom();
  const [shown, setShown] = useControlled(open, defaultOpen);
  const [query, setQuery] = React.useState('');
  const [index, setIndex] = React.useState(0);
  const id = React.useId();
  const set = useEvent((o: boolean) => { setShown(o); onOpenChange?.(o); if (!o) { setQuery(''); setIndex(0); } });
  const toggle = useEvent((e: KeyboardEvent) => {
    if (hotkey && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === hotkey) { e.preventDefault(); set(!shown); }
  });
  React.useEffect(() => { document.addEventListener('keydown', toggle); return () => document.removeEventListener('keydown', toggle); }, [toggle]);
  const q = query.toLowerCase();
  const list = commands.filter(c => [c.label, c.group ?? '', ...(c.keywords ?? [])].some(t => t.toLowerCase().includes(q)));
  const run = (c?: Command) => { if (!c || c.disabled) return; set(false); c.onRun?.(); onSelect?.(c); };
  return (
    <Modal open={shown} onClose={() => set(false)} size={toCss(width)} dialogClassName="pg-palette" aria-label="Command palette">
      <div className="pg-palette-search">
        <SearchIcon />
        <input autoFocus role="combobox" aria-expanded="true" aria-controls={id} aria-activedescendant={list[index] ? `${id}-${index}` : undefined}
          aria-label={locale.search} placeholder={placeholder ?? locale.search} value={query}
          onChange={e => { setQuery(e.target.value); setIndex(0); }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setIndex(i => (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % (list.length || 1)); }
            if (e.key === 'Enter') { e.preventDefault(); run(list[index]); }
          }} />
      </div>
      <div role="listbox" id={id} className="pg-options">
        {list.map((c, i) => (
          <React.Fragment key={c.id}>
            {c.group && c.group !== list[i - 1]?.group && <div className="pg-option-group">{c.group}</div>}
            <div role="option" id={`${id}-${i}`} aria-selected={i === index} aria-disabled={c.disabled || undefined} className={cx('pg-option', { 'pg-focus': i === index, 'pg-disabled': c.disabled })}
              onMouseEnter={() => setIndex(i)} onClick={() => run(c)}>{c.icon}<span className="pg-menu-label">{c.label}</span>{c.shortcut}</div>
          </React.Fragment>
        ))}
        {!list.length && <div className="pg-options-empty">{locale.noResults}</div>}
      </div>
    </Modal>
  );
}
