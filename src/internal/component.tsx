import * as React from 'react';
import { cx } from './utils';

export type BaseProps<E extends HTMLElement = HTMLDivElement, Omitted extends string = never> =
  Omit<React.HTMLAttributes<E>, Omitted> & {
    /** Element or component to render as. */
    as?: React.ElementType;
    /** Replace the default `pg-` class prefix for this component. */
    classPrefix?: string;
  };

/** A styled element whose class is `pg-<name>` plus optional modifiers. */
export function createComponent<P extends object = {}>(
  displayName: string,
  name: string,
  defaultAs: React.ElementType = 'div',
  defaults: React.HTMLAttributes<HTMLElement> = {},
) {
  const Component = React.forwardRef<HTMLElement, BaseProps<HTMLElement> & P>(function Component(
    { as: As = defaultAs, className, classPrefix, ...rest }: BaseProps<HTMLElement>,
    ref,
  ) {
    return <As {...defaults} {...rest} ref={ref} className={cx(classPrefix ?? `pg-${name}`, className)} />;
  });
  Component.displayName = displayName;
  return Component;
}
