import * as React from 'react';
import { cx, toCss, Color } from '../internal/utils';
import { BaseProps, createComponent } from '../internal/component';
import { MenuIcon } from '../internal/icons';

type Spacing = number | string | [number | string, number | string];
const gap = (v?: Spacing) => (Array.isArray(v) ? `${toCss(v[1])} ${toCss(v[0])}` : toCss(v));

export interface BoxProps extends BaseProps<HTMLDivElement, 'color' | 'translate'> {
  /** CSS width; a number is pixels. */
  w?: number | string;
  /** CSS height; a number is pixels. */ h?: number | string;
  /** CSS minimum width; a number is pixels. */ minw?: number | string;
  /** CSS maximum width; a number is pixels. */ maxw?: number | string;
  /** CSS minimum height; a number is pixels. */ minh?: number | string;
  /** CSS maximum height; a number is pixels. */ maxh?: number | string;
  /** CSS margin; a number is pixels. */
  m?: number | string;
  /** CSS top margin; a number is pixels. */ mt?: number | string;
  /** CSS bottom margin; a number is pixels. */ mb?: number | string;
  /** CSS left margin; a number is pixels. */ ml?: number | string;
  /** CSS right margin; a number is pixels. */ mr?: number | string;
  /** CSS left and right margin; a number is pixels. */ mx?: number | string;
  /** CSS top and bottom margin; a number is pixels. */ my?: number | string;
  /** CSS padding; a number is pixels. */
  p?: number | string;
  /** CSS top padding; a number is pixels. */ pt?: number | string;
  /** CSS bottom padding; a number is pixels. */ pb?: number | string;
  /** CSS left padding; a number is pixels. */ pl?: number | string;
  /** CSS right padding; a number is pixels. */ pr?: number | string;
  /** CSS left and right padding; a number is pixels. */ px?: number | string;
  /** CSS top and bottom padding; a number is pixels. */ py?: number | string;
  /** Text colour, any CSS colour. */
  c?: string;
  /** CSS background. */ bg?: string;
  /** CSS display. */ display?: React.CSSProperties['display'];
  /** CSS position. */ position?: React.CSSProperties['position'];
  /** CSS border shorthand, e.g. "1px solid". */
  bd?: string;
  /** CSS corner radius; a number is pixels. */ rounded?: number | string;
  /** CSS box-shadow. */ shadow?: string;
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
  /** Which way the items run. */
  direction?: 'row' | 'row-reverse' | 'column' | 'column-reverse';
  /** Gap between items; [column, row] to set each. */
  spacing?: Spacing;
  /** Cross-axis alignment (CSS align-items). */
  align?: 'flex-start' | 'center' | 'flex-end' | 'baseline' | 'stretch';
  /** Same as `align`. */
  alignItems?: StackProps['align'];
  /** Main-axis alignment (CSS justify-content). */
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  /** Same as `justify`. */
  justifyContent?: StackProps['justify'];
  /** Lets items wrap onto more lines. */
  wrap?: boolean;
  /** Element placed between items. */
  divider?: React.ReactNode;
  /** Accepted for React Suite compatibility; has no effect. */
  childrenRenderMode?: 'wrap' | 'clone';
}

export interface StackItemProps extends BaseProps {
  /** Cross-axis alignment of this item only. */
  alignSelf?: React.CSSProperties['alignSelf'];
  /** CSS flex-grow. */
  grow?: number;
  /** CSS flex-shrink. */ shrink?: number;
  /** CSS flex-basis. */ basis?: number | string;
  /** Position among siblings. */ order?: number;
  /** CSS flex shorthand. */ flex?: React.CSSProperties['flex'];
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

export const HStack = React.forwardRef<HTMLDivElement, StackProps & {
  /** Runs the items right to left. */ reverse?: boolean }>(({ reverse, ...p }, ref) => <Stack direction={reverse ? 'row-reverse' : 'row'} align="center" {...p} ref={ref} />);
export const VStack = React.forwardRef<HTMLDivElement, StackProps & {
  /** Runs the items bottom to top. */ reverse?: boolean }>(({ reverse, ...p }, ref) => <Stack direction={reverse ? 'column-reverse' : 'column'} align="flex-start" {...p} ref={ref} />);

export const Center = React.forwardRef<HTMLDivElement, BoxProps & {
  /** Centres inline, taking only the width it needs. */ inline?: boolean }>(function Center({ inline, className, ...rest }, ref) {
  return <Box {...rest} ref={ref} className={cx('pg-center', { 'pg-center-inline': inline }, className)} />;
});

export interface DividerProps extends BaseProps<HTMLDivElement, 'color'> {
  /** Line style. */
  appearance?: 'solid' | 'dashed' | 'dotted';
  /** Text set into the line. */
  label?: React.ReactNode;
  /** Where the label sits. */
  labelPlacement?: 'start' | 'center' | 'end';
  /** Draws an upright line between inline items. */
  vertical?: boolean;
  /** Line thickness in pixels or a named step. */
  size?: number | 'xs' | 'sm' | 'md' | 'lg';
  /** Line colour. */
  color?: Color | string;
  /** Space on both sides of the line. */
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

type Responsive = number | {
  /** Value from the smallest screens up. */ xs?: number;
  /** Value on small screens and up. */ sm?: number;
  /** Value on medium screens and up. */ md?: number;
  /** Value on large screens and up. */ lg?: number;
  /** Value on extra large screens and up. */ xl?: number;
  /** Value on extra extra large screens and up. */ xxl?: number };

export interface GridProps extends BaseProps {
  /** Fills the full width instead of a fixed centred one. */ fluid?: boolean }
export const Grid = React.forwardRef<HTMLDivElement, GridProps>(function Grid({ as: As = 'div', classPrefix, className, fluid, ...rest }, ref) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? (fluid ? 'pg-grid-fluid' : 'pg-grid'), className)} />;
});

export interface RowProps extends BaseProps {
  /** Space between columns in pixels. */ gutter?: number;
  /** Vertical alignment of the columns. */ align?: 'top' | 'middle' | 'bottom';
  /** How spare width is shared out. */ justify?: 'start' | 'end' | 'center' | 'space-around' | 'space-between' }
export const Row = React.forwardRef<HTMLDivElement, RowProps>(function Row({ as: As = 'div', classPrefix, className, gutter, align, justify, style, ...rest }, ref) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-row', className)}
    style={{ alignItems: align && alignMap[align], justifyContent: justify && justifyMap[justify], ...(gutter !== undefined && { '--pg-gutter': `${gutter}px` }), ...style }} />;
});

export interface ColProps extends BaseProps {
  /** Width out of 24 columns, or per breakpoint. */
  span?: Responsive;
  /** Empty columns to the left, out of 24. */ offset?: Responsive;
  /** Shifts the column right by this many of 24. */ push?: Responsive;
  /** Shifts the column left by this many of 24. */ pull?: Responsive;
  /** Position in the row. */ order?: Responsive;
  /** Width out of 24 on extra small screens and up. */
  xs?: number;
  /** Width out of 24 on small screens and up. */ sm?: number;
  /** Width out of 24 on medium screens and up. */ md?: number;
  /** Width out of 24 on large screens and up. */ lg?: number;
  /** Width out of 24 on extra large screens and up. */ xl?: number;
  /** Width out of 24 on extra extra large screens and up. */ xxl?: number;
  /** Hides the column. */
  hidden?: boolean;
  /** Empty columns to the left on extra small screens and up. */
  xsOffset?: number;
  /** Empty columns to the left on small screens and up. */ smOffset?: number;
  /** Empty columns to the left on medium screens and up. */ mdOffset?: number;
  /** Empty columns to the left on large screens and up. */ lgOffset?: number;
  /** Empty columns to the left on extra large screens and up. */ xlOffset?: number;
  /** Empty columns to the left on extra extra large screens and up. */ xxlOffset?: number;
  /** Shift right on extra small screens and up. */
  xsPush?: number;
  /** Shift right on small screens and up. */ smPush?: number;
  /** Shift right on medium screens and up. */ mdPush?: number;
  /** Shift right on large screens and up. */ lgPush?: number;
  /** Shift right on extra large screens and up. */ xlPush?: number;
  /** Shift right on extra extra large screens and up. */ xxlPush?: number;
  /** Shift left on extra small screens and up. */
  xsPull?: number;
  /** Shift left on small screens and up. */ smPull?: number;
  /** Shift left on medium screens and up. */ mdPull?: number;
  /** Shift left on large screens and up. */ lgPull?: number;
  /** Shift left on extra large screens and up. */ xlPull?: number;
  /** Shift left on extra extra large screens and up. */ xxlPull?: number;
  /** Hides the column on extra small screens. */
  xsHidden?: boolean;
  /** Hides the column on small screens. */ smHidden?: boolean;
  /** Hides the column on medium screens. */ mdHidden?: boolean;
  /** Hides the column on large screens. */ lgHidden?: boolean;
  /** Hides the column on extra large screens. */ xlHidden?: boolean;
  /** Hides the column on extra extra large screens. */ xxlHidden?: boolean;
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
  /** Vertical alignment of the items. */
  align?: 'top' | 'middle' | 'bottom';
  /** How spare width is shared out. */
  justify?: 'start' | 'end' | 'center' | 'space-around' | 'space-between';
}
const alignMap = { top: 'flex-start', middle: 'center', bottom: 'flex-end' };
const justifyMap = { start: 'flex-start', end: 'flex-end', center: 'center', 'space-around': 'space-around', 'space-between': 'space-between' };

export interface FlexboxGridItemProps extends BaseProps {
  /** Width out of 24 columns. */ colspan?: number;
  /** Position among siblings. */ order?: number }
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
  /** Width when open. */
  width?: number | string;
  /** Shows a button that collapses the sidebar. */
  collapsible?: boolean;
  /** Controlled collapsed state for a collapsible sidebar. */
  collapsed?: boolean;
  /** Starts collapsed (uncontrolled). */
  defaultCollapsed?: boolean;
  /** Called when the sidebar is collapsed or opened. */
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
