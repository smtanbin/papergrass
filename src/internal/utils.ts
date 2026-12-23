import * as React from 'react';

export type Size = 'xs' | 'sm' | 'md' | 'lg';
export type Color = 'red' | 'orange' | 'yellow' | 'green' | 'cyan' | 'blue' | 'violet';
export type Placement =
  | 'top' | 'bottom' | 'left' | 'right'
  | 'topStart' | 'topEnd' | 'bottomStart' | 'bottomEnd'
  | 'leftStart' | 'leftEnd' | 'rightStart' | 'rightEnd';

export function cx(...args: Array<string | false | null | undefined | Record<string, unknown>>): string {
  const out: string[] = [];
  for (const a of args) {
    if (!a) continue;
    if (typeof a === 'string') out.push(a);
    else for (const k in a) if (a[k]) out.push(k);
  }
  return out.join(' ');
}

/** State that is controlled when `value` is not undefined. */
export function useControlled<T>(value: T | undefined, defaultValue: T): [T, (v: T) => void, boolean] {
  const [inner, setInner] = React.useState<T>(defaultValue);
  const controlled = value !== undefined;
  const set = React.useCallback((v: T) => { if (!controlled) setInner(v); }, [controlled]);
  return [controlled ? (value as T) : inner, set, controlled];
}

export function mergeRefs<T>(...refs: Array<React.Ref<T> | undefined>) {
  return (node: T | null) => {
    for (const r of refs) {
      if (typeof r === 'function') r(node);
      else if (r) (r as React.MutableRefObject<T | null>).current = node;
    }
  };
}

export function useEvent<A extends unknown[], R>(fn: (...args: A) => R) {
  const ref = React.useRef(fn);
  ref.current = fn;
  return React.useCallback((...args: A) => ref.current(...args), []);
}

export function useClickOutside(active: boolean, refs: Array<React.RefObject<Element | null>>, onOutside: (e: MouseEvent) => void) {
  const handler = useEvent(onOutside);
  const list = useEvent(() => refs);
  React.useEffect(() => {
    if (!active) return;
    const listen = (e: MouseEvent) => {
      if (list().every(r => !r.current || !r.current.contains(e.target as Node))) handler(e);
    };
    document.addEventListener('mousedown', listen);
    return () => document.removeEventListener('mousedown', listen);
  }, [active, handler, list]);
}

export const useIsoLayoutEffect = typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const toCss = (v: number | string | undefined) => (typeof v === 'number' ? `${v}px` : v);

export const textOf = (node: React.ReactNode): string => {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (React.isValidElement(node)) return textOf((node.props as {
  /** Content to read as text. */ children?: React.ReactNode }).children);
  return '';
};
