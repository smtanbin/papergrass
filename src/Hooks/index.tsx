import * as React from 'react';
import { textOf, useEvent } from '../internal/utils';

/* Media queries */
export type MediaQueryKey = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'landscape' | 'portrait' | 'rtl' | 'ltr' | '3xl' | 'dark' | 'light' | 'reduced-motion' | 'inverted-colors' | 'high-contrast' | 'print' | (string & {});
export const breakpoints = { xs: 0, sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1400, '3xl': 1600 };
const named: Record<string, string> = {
  xs: '(max-width: 575px)', landscape: '(orientation: landscape)', portrait: '(orientation: portrait)', rtl: '(dir: rtl)', ltr: '(dir: ltr)',
  dark: '(prefers-color-scheme: dark)', light: '(prefers-color-scheme: light)', 'reduced-motion': '(prefers-reduced-motion: reduce)',
  'inverted-colors': '(inverted-colors: inverted)', 'high-contrast': '(prefers-contrast: more)', print: 'print',
};
const toQuery = (q: string) => named[q] ?? (q in breakpoints ? `(min-width: ${breakpoints[q as keyof typeof breakpoints]}px)` : q);
const supported = () => typeof window !== 'undefined' && !!window.matchMedia;

export function useMediaQuery(query: MediaQueryKey | MediaQueryKey[]): boolean[] {
  const list = ([] as string[]).concat(query).map(toQuery);
  const key = list.join('|');
  const read = () => list.map(q => supported() && window.matchMedia(q).matches);
  const [matches, setMatches] = React.useState(read);
  React.useEffect(() => {
    if (!supported()) return;
    const media = list.map(q => window.matchMedia(q));
    const update = () => setMatches(read());
    update();
    media.forEach(m => m.addEventListener('change', update));
    return () => media.forEach(m => m.removeEventListener('change', update));
  }, [key]);
  return matches;
}

export function useBreakpointValue<T>(values: Partial<Record<keyof typeof breakpoints, T>>, options: {
  /** Used before the screen is measured. */ defaultBreakpoint?: keyof typeof breakpoints } = {}): T | undefined {
  const names = Object.keys(breakpoints) as Array<keyof typeof breakpoints>;
  const matches = useMediaQuery(names.slice(1));
  let index = supported() ? matches.lastIndexOf(true) + 1 : names.indexOf(options.defaultBreakpoint ?? 'xs');
  for (; index >= 0; index--) if (values[names[index]] !== undefined) return values[names[index]];
  return undefined;
}

export function useClipboard({ timeout = 1500 }: {
  /** Milliseconds before `copied` resets. */ timeout?: number } = {}) {
  const [copied, setCopied] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const reset = React.useCallback(() => { setCopied(false); setError(null); }, []);
  const copy = useEvent(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true); setError(null);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), timeout);
    } catch (e) { setError(e as Error); }
  });
  return { copy, copied, error, reset };
}

export interface AsyncSearchOptions<T> {
  /** Keep results per keyword. */
  cache?: boolean;
  /** Milliseconds to wait before searching. */
  debounce?: number;
  /** Returns the results for a query. */
  onSearch?: (keyword: string) => void;
  /** Items before the first search. */
  initialItems?: T[];
}
/** Debounced remote search that ignores out-of-order responses. */
export function useAsyncSearch<T = any>(search: (keyword: string) => Promise<T[]>, options: AsyncSearchOptions<T> = {}) {
  const { cache = true, debounce = 250, onSearch, initialItems = [] } = options;
  const [items, setItems] = React.useState<T[]>(initialItems);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);
  const request = React.useRef(0);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const store = React.useRef(new Map<string, T[]>());
  React.useEffect(() => () => { clearTimeout(timer.current); request.current++; }, []);
  const run = useEvent((keyword: string) => {
    clearTimeout(timer.current);
    const id = ++request.current;
    onSearch?.(keyword);
    const hit = cache ? store.current.get(keyword) : undefined;
    if (hit) { setItems(hit); setLoading(false); setError(null); return; }
    setLoading(true);
    timer.current = setTimeout(async () => {
      try {
        const found = await search(keyword);
        if (cache) store.current.set(keyword, found);
        if (id === request.current) { setItems(found); setError(null); }
      } catch (e) { if (id === request.current) setError(e); }
      finally { if (id === request.current) setLoading(false); }
    }, debounce);
  });
  return { items, loading, error, onSearch: run, clearCache: () => store.current.clear() };
}

/** Filter items by a keyword, for use with picker `onSearch`. */
export function useLocaleSearch<T = any>(items: T[], options: {
  /** Object fields to search. */ keys?: string[];
  /** Language used to compare text. */ locale?: string;
  /** How strictly accents and case must match. */ sensitivity?: 'base' | 'accent' } = {}) {
  const [keyword, setKeyword] = React.useState('');
  const { keys = ['label'], locale, sensitivity = 'base' } = options;
  const norm = (s: string) => (sensitivity === 'base' ? s.normalize('NFD').replace(/\p{M}/gu, '') : s.normalize('NFC')).toLocaleLowerCase(locale);
  const q = norm(keyword.trim());
  const filtered = q
    ? items.filter(item => (typeof item === 'object' && item ? keys.map(k => (item as Record<string, any>)[k]) : [item]).some(v => norm(textOf(v as React.ReactNode)).includes(q)))
    : items;
  return { items: filtered, keyword, onSearch: setKeyword };
}

/* DOMHelper */
const style = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name);
export const DOMHelper = {
  addClass: (el: Element, name: string) => { el.classList.add(...name.split(/\s+/).filter(Boolean)); return el; },
  removeClass: (el: Element, name: string) => { el.classList.remove(...name.split(/\s+/).filter(Boolean)); return el; },
  hasClass: (el: Element, name: string) => el.classList.contains(name),
  toggleClass: (el: Element, name: string) => { el.classList.toggle(name); return el; },
  addStyle: (el: HTMLElement, styles: Record<string, string>) => Object.entries(styles).forEach(([k, v]) => el.style.setProperty(k, v)),
  getStyle: style,
  contains: (context: Node, node: Node) => context.contains(node),
  getHeight: (el: Element) => el.getBoundingClientRect().height,
  getWidth: (el: Element) => el.getBoundingClientRect().width,
  getOffset: (el: Element) => { const r = el.getBoundingClientRect(); return { top: r.top + window.scrollY, left: r.left + window.scrollX, width: r.width, height: r.height }; },
  getPosition: (el: HTMLElement) => ({ top: el.offsetTop, left: el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight }),
  scrollTop: (el: Element, value?: number) => (value === undefined ? el.scrollTop : (el.scrollTop = value)),
  scrollLeft: (el: Element, value?: number) => (value === undefined ? el.scrollLeft : (el.scrollLeft = value)),
  on: (target: EventTarget, type: string, listener: EventListener, options?: boolean) => {
    target.addEventListener(type, listener, options);
    return { off: () => target.removeEventListener(type, listener, options) };
  },
  off: (target: EventTarget, type: string, listener: EventListener, options?: boolean) => target.removeEventListener(type, listener, options),
};

/* StyleRegistry: collects runtime CSS (e.g. for CSP nonces or server rendering). */
export function createStyleRegistry(options: {
  /** Content security policy nonce for the style tags. */ nonce?: string } = {}) {
  const rules = new Map<string, string>();
  return {
    nonce: options.nonce,
    add(id: string, css: string) { rules.set(id, css); },
    remove(id: string) { rules.delete(id); },
    styles: () => Array.from(rules, ([id, css]) => <style key={id} data-pg-style={id} nonce={options.nonce}>{css}</style>),
    flush() { rules.clear(); },
  };
}
const RegistryContext = React.createContext<ReturnType<typeof createStyleRegistry> | null>(null);
export function StyleRegistry({ registry, children }: {
  /** The style registry to use. */ registry: ReturnType<typeof createStyleRegistry>;
  /** Content that uses it. */ children?: React.ReactNode }) {
  return <RegistryContext.Provider value={registry}>{children}</RegistryContext.Provider>;
}
export const useStyleRegistry = () => React.useContext(RegistryContext);
