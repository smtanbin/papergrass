import * as React from 'react';
import { createPortal } from 'react-dom';
import { cx, Placement, useClickOutside, useIsoLayoutEffect, mergeRefs } from './utils';

const flip = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;
type Side = keyof typeof flip;

export function position(anchor: DOMRect, popup: {
  /** Width in pixels. */ width: number;
  /** Height in pixels. */ height: number }, placement: Placement, view: {
  /** Width in pixels. */ width: number;
  /** Height in pixels. */ height: number }, gap = 6) {
  const match = /^(top|bottom|left|right)(Start|End)?$/.exec(placement)!;
  let side = match[1] as Side;
  const align = match[2];
  const room: Record<Side, number> = { top: anchor.top, bottom: view.height - anchor.bottom, left: anchor.left, right: view.width - anchor.right };
  const need = side === 'top' || side === 'bottom' ? popup.height + gap : popup.width + gap;
  if (room[side] < need && room[flip[side]] > room[side]) side = flip[side];
  const vertical = side === 'top' || side === 'bottom';
  const along = (start: number, size: number, own: number) => (align === 'Start' ? start : align === 'End' ? start + size - own : start + (size - own) / 2);
  let top = vertical ? (side === 'top' ? anchor.top - popup.height - gap : anchor.bottom + gap) : along(anchor.top, anchor.height, popup.height);
  let left = vertical ? along(anchor.left, anchor.width, popup.width) : side === 'left' ? anchor.left - popup.width - gap : anchor.right + gap;
  if (vertical) left = Math.max(4, Math.min(left, view.width - popup.width - 4));
  else top = Math.max(4, Math.min(top, view.height - popup.height - 4));
  return { top, left, side };
}

export interface PopupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Element the popup is placed against. */
  anchor: React.RefObject<HTMLElement | null>;
  /** Whether the popup shows. */
  open: boolean;
  /** Called on Escape or an outside click. */
  onDismiss?: (reason: 'outside' | 'escape') => void;
  /** Side of the anchor to open on. */
  placement?: Placement;
  /** Where the popup is mounted. */
  container?: HTMLElement | (() => HTMLElement) | null;
  /** Give the popup at least the anchor's width. */
  matchWidth?: boolean;
  /** Extra nodes that count as inside the popup. */
  within?: Array<React.RefObject<Element | null>>;
  /** Receives the popup element. */
  popupRef?: React.Ref<HTMLDivElement>;
}

/** Portal positioned next to an anchor. Closes on Escape and outside click. */
export function Popup({ anchor, open, onDismiss, placement = 'bottomStart', container, matchWidth, within = [], popupRef, className, style, children, ...rest }: PopupProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState<ReturnType<typeof position> | null>(null);

  const update = React.useCallback(() => {
    if (!anchor.current || !ref.current) return;
    const next = position(anchor.current.getBoundingClientRect(), { width: ref.current.offsetWidth, height: ref.current.offsetHeight }, placement,
      { width: window.innerWidth, height: window.innerHeight });
    setPos(p => (p && p.top === next.top && p.left === next.left && p.side === next.side ? p : next));
  }, [anchor, placement]);

  useIsoLayoutEffect(() => { if (open) update(); });
  React.useEffect(() => {
    if (!open) { setPos(null); return; }
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update, true); window.removeEventListener('resize', update); };
  }, [open, update]);

  useClickOutside(open && !!onDismiss, [ref, anchor, ...within], () => onDismiss?.('outside'));
  React.useEffect(() => {
    if (!open || !onDismiss) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      if (ref.current?.contains(document.activeElement)) (anchor.current?.querySelector<HTMLElement>('input,button,[tabindex]') ?? anchor.current)?.focus();
      onDismiss('escape');
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open, onDismiss, anchor]);

  if (!open || typeof document === 'undefined') return null;
  const target = typeof container === 'function' ? container() : container ?? anchor.current?.closest<HTMLElement>('dialog, [role="dialog"]') ?? document.body;
  return createPortal(
    <div {...rest} ref={mergeRefs(ref, popupRef)} data-side={pos?.side} className={cx('pg-popup', className)}
      style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? undefined : 'hidden', minWidth: matchWidth ? anchor.current?.offsetWidth : undefined, ...style }}>
      {children}
    </div>,
    target,
  );
}
