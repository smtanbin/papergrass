import * as React from 'react';
import { cx, toCss, Color } from '../internal/utils';
import { BaseProps, createComponent } from '../internal/component';
import { MenuIcon } from '../internal/icons';

type Spacing = number | string | [number | string, number | string];
const gap = (v?: Spacing) => (Array.isArray(v) ? `${toCss(v[1])} ${toCss(v[0])}` : toCss(v));

export interface BoxProps extends BaseProps<HTMLDivElement, 'color' | 'translate'> {
  w?: number | string; h?: number | string; minw?: number | string; maxw?: number | string; minh?: number | string; maxh?: number | string;
  m?: number | string; mt?: number | string; mb?: number | string; ml?: number | string; mr?: number | string; mx?: number | string; my?: number | string;
  p?: number | string; pt?: number | string; pb?: number | string; pl?: number | string; pr?: number | string; px?: number | string; py?: number | string;
  c?: string; bg?: string; display?: React.CSSProperties['display']; position?: React.CSSProperties['position'];
  bd?: string; rounded?: number | string; shadow?: string;
}

const boxMap: Record<string, string[]> = {
  w: ['width'], h: ['height'], minw: ['minWidth'], maxw: ['maxWidth'], minh: ['minHeight'], maxh: ['maxHeight'],
  m: ['margin'], mt: ['marginTop'], mb: ['marginBottom'], ml: ['marginLeft'], mr: ['marginRight'], mx: ['marginLeft', 'marginRight'], my: ['marginTop', 'marginBottom'],
  p: ['padding'], pt: ['paddingTop'], pb: ['paddingBottom'], pl: ['paddingLeft'], pr: ['paddingRight'], px: ['paddingLeft', 'paddingRight'], py: ['paddingTop', 'paddingBottom'],
  c: ['color'], bg: ['background'], display: ['display'], position: ['position'], bd: ['border'], rounded: ['borderRadius'], shadow: ['boxShadow'],
};

export const Box = React.forwardRef<HTMLDivElement, BoxProps>(function Box({ as: As = 'div', classPrefix, className, style, ...props }, ref) {
  const css: Record<string, unknown> = {};
  const rest: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props)) {
    if (boxMap[k]) boxMap[k].forEach(p => (css[p] = toCss(v as string)));
    else rest[k] = v;
  }
  return <As {...rest} ref={ref} style={{ ...css, ...style }} className={cx(classPrefix ?? 'pg-box', className)} />;
});

export interface StackProps extends BaseProps {
  direction?: 'row' | 'row-reverse' | 'column' | 'column-reverse';
  spacing?: Spacing;
  align?: 'flex-start' | 'center' | 'flex-end' | 'baseline' | 'stretch';
  alignItems?: StackProps['align'];
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  justifyContent?: StackProps['justify'];
  wrap?: boolean;
  divider?: React.ReactNode;
  childrenRenderMode?: 'wrap' | 'clone';
}

export interface StackItemProps extends BaseProps {
  alignSelf?: React.CSSProperties['alignSelf'];
  grow?: number; shrink?: number; basis?: number | string; order?: number; flex?: React.CSSProperties['flex'];
}

const StackItem = React.forwardRef<HTMLDivElement, StackItemProps>(function StackItem(
  { as: As = 'div', classPrefix, className, alignSelf, grow, shrink, basis, order, flex, style, ...rest }, ref,
) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-stack-item', className)}
    style={{ alignSelf, flexGrow: grow, flexShrink: shrink, flexBasis: toCss(basis), order, flex, ...style }} />;
});

const BaseStack = React.forwardRef<HTMLDivElement, StackProps>(function Stack(
  { as: As = 'div', classPrefix, className, direction = 'row', spacing = 8, align, alignItems = align, justify, justifyContent = justify, wrap, divider, childrenRenderMode, children, style, ...rest }, ref,
) {
  const items = React.Children.toArray(children);
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-stack', className)}
      style={{ flexDirection: direction, gap: gap(spacing), alignItems, justifyContent, flexWrap: wrap ? 'wrap' : undefined, ...style }}>
      {divider ? items.map((c, i) => <React.Fragment key={i}>{i > 0 && divider}{c}</React.Fragment>) : children}
    </As>
  );
});
export const Stack = Object.assign(BaseStack, { Item: StackItem });

export const HStack = React.forwardRef<HTMLDivElement, StackProps & { reverse?: boolean }>(({ reverse, ...p }, ref) => <Stack direction={reverse ? 'row-reverse' : 'row'} align="center" {...p} ref={ref} />);
export const VStack = React.forwardRef<HTMLDivElement, StackProps & { reverse?: boolean }>(({ reverse, ...p }, ref) => <Stack direction={reverse ? 'column-reverse' : 'column'} align="flex-start" {...p} ref={ref} />);

export const Center = React.forwardRef<HTMLDivElement, BoxProps & { inline?: boolean }>(function Center({ inline, className, ...rest }, ref) {
  return <Box {...rest} ref={ref} className={cx('pg-center', { 'pg-center-inline': inline }, className)} />;
});

export interface DividerProps extends BaseProps<HTMLDivElement, 'color'> {
  appearance?: 'solid' | 'dashed' | 'dotted';
  label?: React.ReactNode;
  labelPlacement?: 'start' | 'center' | 'end';
  vertical?: boolean;
  size?: number | 'xs' | 'sm' | 'md' | 'lg';
  color?: Color | string;
  spacing?: number | string;
}
const thickness = { xs: 1, sm: 2, md: 3, lg: 4 };

export const Divider = React.forwardRef<HTMLDivElement, DividerProps>(function Divider(
  { as: As = 'div', classPrefix, className, appearance = 'solid', label, labelPlacement = 'center', vertical, size = 1, color, spacing, children, style, ...rest }, ref,
) {
  const content = label ?? children;
  const width = typeof size === 'number' ? size : thickness[size];
  const vars = { '--pg-divider-style': appearance, '--pg-divider-width': `${width}px`, '--pg-divider-color': color, margin: spacing !== undefined ? (vertical ? `0 ${toCss(spacing)}` : `${toCss(spacing)} 0`) : undefined };
  return (
    <As {...rest} ref={ref} role="separator" aria-orientation={vertical ? 'vertical' : 'horizontal'} style={{ ...vars, ...style }}
      className={cx(classPrefix ?? 'pg-divider', vertical ? 'pg-divider-vertical' : 'pg-divider-horizontal', content ? `pg-divider-${labelPlacement}` : false, { 'pg-divider-labelled': content }, className)}>
      {content && <span>{content}</span>}
    </As>
  );
});

type Responsive = number | { xs?: number; sm?: number; md?: number; lg?: number; xl?: number; xxl?: number };

export interface GridProps extends BaseProps { fluid?: boolean }
export const Grid = React.forwardRef<HTMLDivElement, GridProps>(function Grid({ as: As = 'div', classPrefix, className, fluid, ...rest }, ref) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? (fluid ? 'pg-grid-fluid' : 'pg-grid'), className)} />;
});

export interface RowProps extends BaseProps { gutter?: number; align?: 'top' | 'middle' | 'bottom'; justify?: 'start' | 'end' | 'center' | 'space-around' | 'space-between' }
export const Row = React.forwardRef<HTMLDivElement, RowProps>(function Row({ as: As = 'div', classPrefix, className, gutter, align, justify, style, ...rest }, ref) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-row', className)}
    style={{ alignItems: align && alignMap[align], justifyContent: justify && justifyMap[justify], ...(gutter !== undefined && { '--pg-gutter': `${gutter}px` }), ...style }} />;
});

export interface ColProps extends BaseProps {
  /** Width out of 24 columns, or per breakpoint. */
  span?: Responsive; offset?: Responsive; push?: Responsive; pull?: Responsive; order?: Responsive;
  xs?: number; sm?: number; md?: number; lg?: number; xl?: number; xxl?: number;
  hidden?: boolean;
  xsOffset?: number; smOffset?: number; mdOffset?: number; lgOffset?: number; xlOffset?: number; xxlOffset?: number;
  xsPush?: number; smPush?: number; mdPush?: number; lgPush?: number; xlPush?: number; xxlPush?: number;
  xsPull?: number; smPull?: number; mdPull?: number; lgPull?: number; xlPull?: number; xxlPull?: number;
  xsHidden?: boolean; smHidden?: boolean; mdHidden?: boolean; lgHidden?: boolean; xlHidden?: boolean; xxlHidden?: boolean;
}
export const Col = React.forwardRef<HTMLDivElement, ColProps>(function Col(
  { as: As = 'div', classPrefix, className, span, offset, push, pull, order, xs, sm, md, lg, xl, xxl, hidden, style, ...props }, ref,
) {
  const vars: Record<string, string | number> = {};
  const classes: string[] = [];
  const apply = (name: string, value?: Responsive) => {
    if (value === undefined) return;
    const map = typeof value === 'number' ? { xs: value } : value;
    for (const [bp, n] of Object.entries(map)) { vars[`--pg-${name}-${bp}`] = n as number; classes.push(`pg-col-${name}-${bp}`); }
  };
  apply('span', span); apply('offset', offset); apply('push', push); apply('pull', pull); apply('order', order);
  Object.entries({ xs, sm, md, lg, xl, xxl }).forEach(([bp, n]) => n !== undefined && apply('span', { [bp]: n }));
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    const match = /^(xs|sm|md|lg|xl|xxl)(Offset|Push|Pull|Hidden)$/.exec(key);
    if (!match) rest[key] = value;
    else if (match[2] === 'Hidden') { if (value) classes.push(`pg-col-hidden-${match[1]}`); }
    else if (value !== undefined) apply(match[2].toLowerCase(), { [match[1]]: value as number });
  }
  return <As {...rest} hidden={hidden} ref={ref} style={{ ...vars, ...style }} className={cx(classPrefix ?? 'pg-col', ...classes, className)} />;
});

export interface FlexboxGridProps extends BaseProps {
  align?: 'top' | 'middle' | 'bottom';
  justify?: 'start' | 'end' | 'center' | 'space-around' | 'space-between';
}
const alignMap = { top: 'flex-start', middle: 'center', bottom: 'flex-end' };
const justifyMap = { start: 'flex-start', end: 'flex-end', center: 'center', 'space-around': 'space-around', 'space-between': 'space-between' };

export interface FlexboxGridItemProps extends BaseProps { colspan?: number; order?: number }
const FlexboxGridItem = React.forwardRef<HTMLDivElement, FlexboxGridItemProps>(function FlexboxGridItem(
  { as: As = 'div', classPrefix, className, colspan = 0, order, style, ...rest }, ref,
) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-flexbox-item', className)}
    style={{ ...(colspan && { width: `${(colspan / 24) * 100}%` }), order, ...style }} />;
});
const BaseFlexboxGrid = React.forwardRef<HTMLDivElement, FlexboxGridProps>(function FlexboxGrid(
  { as: As = 'div', classPrefix, className, align = 'top', justify = 'start', style, ...rest }, ref,
) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-flexbox', className)}
    style={{ alignItems: alignMap[align], justifyContent: justifyMap[justify], ...style }} />;
});
export const FlexboxGrid = Object.assign(BaseFlexboxGrid, { Item: FlexboxGridItem });

export const Container = React.forwardRef<HTMLDivElement, BaseProps>(function Container({ as: As = 'div', classPrefix, className, children, ...rest }, ref) {
  const hasSidebar = React.Children.toArray(children).some(c => React.isValidElement(c) && c.type === Sidebar);
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-container', { 'pg-container-has-sidebar': hasSidebar }, className)}>{children}</As>;
});
export const Header = createComponent('Header', 'header', 'header');
export const Content = createComponent('Content', 'content', 'main');
export const Footer = createComponent('Footer', 'footer', 'footer');

export interface SidebarProps extends BaseProps {
  width?: number | string;
  collapsible?: boolean;
  /** Controlled collapsed state for a collapsible sidebar. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapse?: (collapsed: boolean) => void;
}
export const Sidebar = React.forwardRef<HTMLDivElement, SidebarProps>(function Sidebar(
  { as: As = 'aside', classPrefix, className, width = 260, collapsible, collapsed, defaultCollapsed = false, onCollapse, style, children, ...rest }, ref,
) {
  const [inner, setInner] = React.useState(defaultCollapsed);
  const isCollapsed = collapsed ?? inner;
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-sidebar', 'pg-glass', { 'pg-sidebar-collapsed': isCollapsed }, className)}
      style={{ width: isCollapsed ? 56 : toCss(width), ...style }}>
      {collapsible && (
        <button type="button" className="pg-close" aria-label="Toggle sidebar" aria-expanded={!isCollapsed}
          onClick={() => { setInner(!isCollapsed); onCollapse?.(!isCollapsed); }}><MenuIcon /></button>
      )}
      {children}
    </As>
  );
});
