import * as React from 'react';
import { enUS, Locale } from '../internal/i18n';

export type Theme = 'light' | 'dark' | 'high-contrast';
export interface CustomProviderProps {
  /** The part of the app that gets these settings. */
  children?: React.ReactNode;
  /** Colour theme applied to `document.body`. */
  theme?: Theme;
  /** Text direction. */
  rtl?: boolean;
  /** Partial locale strings merged over English. */
  locale?: Partial<Locale>;
  /** Default date format for date components. */
  formatDate?: (date: Date, format: string) => string;
  /** Turn off the click ripple. */
  disableRipple?: boolean;
  /** Default props per component name, e.g. `{ Button: { size: 'sm' } }`. */
  components?: Record<string, {
  /** Default props per component name, e.g. { Button: { size: "sm" } }. */ defaultProps?: Record<string, unknown> }>;
}

interface Ctx extends Omit<CustomProviderProps, 'children' | 'locale'> {
  /** Texts and date names in use. */ locale: Locale }
const Context = React.createContext<Ctx>({ locale: enUS });

export function CustomProvider({ children, theme, rtl, locale, ...rest }: CustomProviderProps) {
  React.useEffect(() => {
    if (!theme) return;
    document.body.setAttribute('data-pg-theme', theme);
    return () => document.body.removeAttribute('data-pg-theme');
  }, [theme]);
  React.useEffect(() => {
    if (rtl === undefined) return;
    const previous = document.documentElement.dir;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    return () => { document.documentElement.dir = previous; };
  }, [rtl]);
  const value = React.useMemo(() => ({ ...rest, theme, rtl, locale: { ...enUS, ...locale } }), [theme, rtl, locale, rest]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useCustom = () => React.useContext(Context);

export function useDefaults<P>(name: string, props: P): P {
  const { components } = useCustom();
  return { ...(components?.[name]?.defaultProps as object), ...props } as P;
}
