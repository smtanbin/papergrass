import * as React from 'react';
import { cx, Color, Size, toCss, useControlled, clamp } from '../internal/utils';
import { BaseProps, createComponent } from '../internal/component';
import { ArrowDown, ArrowUp, CheckIcon, ChevronDown, CloseIcon, ErrorIcon, InboxIcon, UserIcon } from '../internal/icons';
import { useCustom, useDefaults } from '../CustomProvider';

/* Avatar */
export interface AvatarProps extends BaseProps<HTMLDivElement, 'color' | 'onError'> {
  /** Width and height. */
  size?: Size | 'xl' | 'xxl' | number;
  /** Image URL. */
  src?: string;
  /** Native img sizes. */ sizes?: string;
  /** Native img srcset. */ srcSet?: string;
  /** Image description. */ alt?: string;
  /** Extra attributes for the img. */
  imgProps?: React.ImgHTMLAttributes<HTMLImageElement>;
  /** Round avatar. */
  circle?: boolean;
  /** Adds a ring around it. */ bordered?: boolean;
  /** Background colour. */ color?: Color;
  /** Called when the image fails to load; a fallback icon is shown. */
  onError?: React.ReactEventHandler<HTMLImageElement>;
}
const AvatarContext = React.createContext<{
  /** Size shared by the group. */ size?: AvatarProps['size'];
  /** Border shared by the group. */ bordered?: boolean }>({});
export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(function Avatar(props, ref) {
  const group = React.useContext(AvatarContext);
  const { as: As = 'div', classPrefix, className, size = group.size ?? 'md', src, sizes, srcSet, alt, imgProps, circle, bordered = group.bordered, color, onError, children, style, ...rest } = useDefaults('Avatar', props);
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [src]);
  return (
    <As {...rest} ref={ref} data-color={color} style={{ ...(typeof size === 'number' && { width: size, height: size }), ...style }}
      className={cx(classPrefix ?? 'pg-avatar', typeof size === 'string' && `pg-size-${size}`, { 'pg-circle': circle, 'pg-bordered': bordered }, className)}>
      {src && !failed
        ? <img {...imgProps} src={src} sizes={sizes} srcSet={srcSet} alt={alt ?? ''} onError={e => { setFailed(true); onError?.(e); }} />
        : children ?? <UserIcon role={alt ? 'img' : undefined} aria-label={alt} aria-hidden={alt ? undefined : true} />}
    </As>
  );
});

export interface AvatarGroupProps extends BaseProps {
  /** Overlaps the avatars. */ stack?: boolean;
  /** Gap between avatars. */ spacing?: number;
  /** Size for every avatar. */ size?: AvatarProps['size'];
  /** Ring on every avatar. */ bordered?: boolean }
export const AvatarGroup = React.forwardRef<HTMLDivElement, AvatarGroupProps>(function AvatarGroup(
  { as: As = 'div', classPrefix, className, stack, spacing, size, bordered = stack, style, ...rest }, ref,
) {
  return (
    <AvatarContext.Provider value={{ size, bordered }}>
      <As {...rest} ref={ref} style={{ gap: stack ? undefined : spacing, ...style }} className={cx(classPrefix ?? 'pg-avatar-group', { 'pg-avatar-stack': stack }, className)} />
    </AvatarContext.Provider>
  );
});

/* Badge */
export interface BadgeProps extends BaseProps<HTMLDivElement, 'color' | 'content'> {
  /** Text or number in the badge; without it a dot shows. */
  content?: React.ReactNode;
  /** Larger numbers show as "99+". */
  maxCount?: number;
  /** Badge colour. */
  color?: Color;
  /** Draws a ring around the badge. */
  outline?: boolean;
  /** Corner the badge sits on. */
  placement?: 'topStart' | 'topEnd' | 'bottomStart' | 'bottomEnd';
  /** Smaller badge. */
  compact?: boolean;
  /** Shape of the wrapped item, to position the badge. */
  shape?: 'rectangle' | 'circle';
  /** Badge size. */
  size?: Size;
  /** Nudge in pixels, [x, y]. */
  offset?: [number | string, number | string];
  /** Hides the badge. */
  invisible?: boolean;
}
export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(function Badge(
  { as: As = 'div', classPrefix, className, content, maxCount = 99, color = 'red', outline = true, placement = 'topEnd', compact = true, shape = 'rectangle', size = 'md', offset, invisible, children, style, ...rest }, ref,
) {
  const dot = content === undefined || content === true;
  const shown = dot ? null : typeof content === 'number' && content > maxCount ? `${maxCount}+` : content;
  const mark = !invisible && content !== false && (
    <sup className={cx('pg-badge-content', `pg-size-${size}`, { 'pg-badge-dot': dot, 'pg-badge-outline': outline, 'pg-badge-compact': compact, 'pg-circle': shape === 'circle' })}
      data-color={color} style={offset && { marginLeft: toCss(offset[0]), marginTop: toCss(offset[1]) }}>{shown}</sup>
  );
  return (
    <As {...rest} ref={ref} style={style} className={cx(classPrefix ?? 'pg-badge', children ? `pg-badge-wrap pg-badge-${placement}` : 'pg-badge-independent', className)}>
      {children}{mark}
    </As>
  );
});

/* Tag */
export interface TagProps extends BaseProps<HTMLDivElement, 'color'> {
  /** Cut-paper look with texture and shadows. Off by default. */
  paper?: boolean;
  /** Tag size. */
  size?: 'sm' | 'md' | 'lg';
  /** Tag colour. */ color?: Color;
  /** Shows a remove button. */ closable?: boolean;
  /** Called when the remove button is pressed. */
  onClose?: (event: React.MouseEvent) => void;
}
export const Tag = React.forwardRef<HTMLDivElement, TagProps>(function Tag(
  { as: As = 'div', classPrefix, className, paper, size = 'md', color, closable, onClose, children, ...rest }, ref,
) {
  const { locale } = useCustom();
  return (
    <As {...rest} ref={ref} data-color={color} className={cx(classPrefix ?? 'pg-tag', `pg-size-${size}`, { 'pg-paper': paper }, className)}>
      <span className="pg-tag-text">{children}</span>
      {closable && <button type="button" className="pg-close" aria-label={locale.close} onClick={onClose}><CloseIcon /></button>}
    </As>
  );
});
export const TagGroup = createComponent('TagGroup', 'tag-group');

/* Card */
export interface CardProps extends BaseProps {
  /** Cut-paper look with texture and shadows. Off by default. */
  paper?: boolean;
  /** Draws a border. */
  bordered?: boolean;
  /** Adds a shadow. */
  shaded?: boolean | 'hover';
  /** Card width. */
  width?: number | string;
  /** Stacks the parts in a column or row. */
  direction?: 'row' | 'column';
  /** Padding and text size. */
  size?: 'sm' | 'md' | 'lg';
}
const BaseCard = React.forwardRef<HTMLDivElement, CardProps>(function Card(
  { as: As = 'div', classPrefix, className, paper, bordered = true, shaded, width, direction = 'column', size = 'md', style, ...rest }, ref,
) {
  return <As {...rest} ref={ref} style={{ width: toCss(width), flexDirection: direction, ...style }}
    className={cx(classPrefix ?? 'pg-card', `pg-size-${size}`, { 'pg-paper': paper, 'pg-bordered': bordered, 'pg-shaded': shaded === true, 'pg-shaded-hover': shaded === 'hover' }, className)} />;
});
export const Card = Object.assign(BaseCard, {
  Header: createComponent('CardHeader', 'card-header'),
  Body: createComponent('CardBody', 'card-body'),
  Footer: createComponent('CardFooter', 'card-footer'),
});
export interface CardGroupProps extends BaseProps {
  /** Cards per row. */ columns?: number;
  /** Gap between cards. */ spacing?: number }
export const CardGroup = React.forwardRef<HTMLDivElement, CardGroupProps>(function CardGroup(
  { as: As = 'div', classPrefix, className, columns, spacing = 16, style, ...rest }, ref,
) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-card-group', className)}
    style={{ gap: spacing, gridTemplateColumns: columns ? `repeat(${columns}, minmax(0, 1fr))` : undefined, ...style }} />;
});

/* Panel, PanelGroup, Accordion */
interface GroupCtx {
  /** Only one panel stays open. */ accordion?: boolean;
  /** Key of the open panel. */ activeKey?: React.Key | null;
  /** Opens or closes a panel. */ toggle: (key: React.Key | undefined, e: React.SyntheticEvent) => void }
const PanelContext = React.createContext<GroupCtx | null>(null);

export interface PanelProps extends BaseProps<HTMLDivElement, 'onSelect' | 'onToggle'> {
  /** Cut-paper look with texture and shadows. Off by default. */
  paper?: boolean;
  /** Heading content. */
  header?: React.ReactNode;
  /** Draws a border. */
  bordered?: boolean;
  /** Adds a shadow. */ shaded?: boolean;
  /** Removes the body padding. */ bodyFill?: boolean;
  /** Shows shadows when the body scrolls. */ scrollShadow?: boolean;
  /** Extra attributes for the body. */
  bodyProps?: React.HTMLAttributes<HTMLDivElement>;
  /** The header opens and closes the body. */
  collapsible?: boolean;
  /** Whether the body is open. */ expanded?: boolean;
  /** Starts open (uncontrolled). */ defaultExpanded?: boolean;
  /** Stops the panel opening or closing. */ disabled?: boolean;
  /** Identifies the panel in a group. */
  eventKey?: React.Key;
  /** Icon component for the arrow. */
  caretAs?: React.ElementType;
  /** ARIA role of the header. */
  headerRole?: string;
  /** ARIA role of the body. */ panelRole?: string;
  /** Called when the header is clicked. */
  onSelect?: (eventKey: React.Key | undefined, event: React.SyntheticEvent) => void;
  /** Called with the new open state. */
  onToggle?: (expanded: boolean) => void;
}
export const Panel = React.forwardRef<HTMLDivElement, PanelProps>(function Panel(
  { as: As = 'div', classPrefix, className, paper, header, bordered, shaded, bodyFill, scrollShadow, bodyProps, collapsible, expanded, defaultExpanded = false, disabled, eventKey, caretAs: Caret = ChevronDown, headerRole = 'button', panelRole, onSelect, onToggle, id, children, ...rest }, ref,
) {
  const group = React.useContext(PanelContext);
  const auto = React.useId();
  const bodyId = `${id ?? auto}-body`;
  const [inner, setInner] = useControlled(expanded, defaultExpanded);
  const canCollapse = collapsible || !!group?.accordion;
  const open = !canCollapse || (expanded ?? (group?.accordion ? group.activeKey === eventKey : inner));
  const toggle = (event: React.SyntheticEvent) => {
    if (disabled) return;
    onSelect?.(eventKey, event);
    if (group?.accordion) group.toggle(eventKey, event);
    else setInner(!open);
    onToggle?.(!open);
  };
  return (
    <As {...rest} ref={ref} id={id} role={panelRole} className={cx(classPrefix ?? 'pg-panel', { 'pg-paper': paper, 'pg-bordered': bordered, 'pg-shaded': shaded, 'pg-expanded': open, 'pg-collapsible': canCollapse, 'pg-disabled': disabled }, className)}>
      {header != null && (canCollapse
        ? <div className="pg-panel-header" role={headerRole} tabIndex={disabled ? -1 : 0} aria-expanded={open} aria-controls={bodyId} aria-disabled={disabled || undefined}
            onClick={toggle} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); } }}>
            <span>{header}</span><Caret className="pg-panel-caret" />
          </div>
        : <div className="pg-panel-header">{header}</div>)}
      {open && <div {...bodyProps} id={bodyId} className={cx('pg-panel-body', { 'pg-fill': bodyFill, 'pg-scroll-shadow': scrollShadow }, bodyProps?.className)}>{children}</div>}
    </As>
  );
});

export interface PanelGroupProps extends BaseProps<HTMLDivElement, 'onSelect'> {
  /** Only one panel stays open. */
  accordion?: boolean;
  /** Draws a border round the group. */ bordered?: boolean;
  /** Key of the open panel. */
  activeKey?: React.Key | null;
  /** Panel open at first. */ defaultActiveKey?: React.Key;
  /** Called when a panel header is clicked. */
  onSelect?: (eventKey: React.Key | undefined, event: React.SyntheticEvent) => void;
}
export const PanelGroup = React.forwardRef<HTMLDivElement, PanelGroupProps>(function PanelGroup(
  { as: As = 'div', classPrefix, className, accordion, bordered, activeKey, defaultActiveKey, onSelect, ...rest }, ref,
) {
  const [active, setActive] = useControlled<React.Key | null>(activeKey, defaultActiveKey ?? null);
  const toggle: GroupCtx['toggle'] = (key, e) => { onSelect?.(key, e); setActive(active === key ? null : key ?? null); };
  return (
    <PanelContext.Provider value={{ accordion, activeKey: active, toggle }}>
      <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-panel-group', { 'pg-bordered': bordered }, className)} />
    </PanelContext.Provider>
  );
});
const BaseAccordion = React.forwardRef<HTMLDivElement, PanelGroupProps>((p, ref) => <PanelGroup accordion {...p} ref={ref} />);
export const Accordion = Object.assign(BaseAccordion, { Panel });

/* List */
export interface ListProps extends BaseProps<HTMLDivElement, 'onSelect'> {
  /** Row padding. */
  size?: 'sm' | 'md' | 'lg';
  /** Draws a border. */ bordered?: boolean;
  /** Highlights the row under the pointer. */ hover?: boolean;
  /** Lines between rows. */ divider?: boolean;
  /** Allow items to be reordered by dragging. */
  sortable?: boolean;
  /** Called after a row is moved. */
  onSort?: (payload: {
  /** Where the row was. */ oldIndex: number;
  /** Where the row went. */ newIndex: number }) => void;
}
const ListContext = React.createContext<{
  /** Row padding. */ size: string;
  /** Rows can be dragged. */ sortable?: boolean;
  /** Drag state. */ drag: React.MutableRefObject<number | null>;
  /** Reports a move. */ onSort?: ListProps['onSort'] } | null>(null);
export interface ListItemProps extends BaseProps {
  /** Position, needed for sorting. */ index?: number;
  /** Stops the row being dragged. */ disabled?: boolean;
  /** Row padding. */ size?: 'sm' | 'md' | 'lg' }
const ListItem = React.forwardRef<HTMLDivElement, ListItemProps>(function ListItem(
  { as: As = 'div', classPrefix, className, index, disabled, size, ...rest }, ref,
) {
  const list = React.useContext(ListContext);
  const draggable = !!list?.sortable && !disabled && index !== undefined;
  return <As role="listitem" {...rest} ref={ref} draggable={draggable || undefined}
    onDragStart={() => { if (list) list.drag.current = index!; }}
    onDragOver={(e: React.DragEvent) => { if (list?.sortable) e.preventDefault(); }}
    onDrop={() => { const from = list?.drag.current; if (draggable && from != null && from !== index) list!.onSort?.({ oldIndex: from, newIndex: index! }); if (list) list.drag.current = null; }}
    className={cx(classPrefix ?? 'pg-list-item', `pg-size-${size ?? list?.size ?? 'md'}`, { 'pg-disabled': disabled, 'pg-sortable': draggable }, className)} />;
});
const BaseList = React.forwardRef<HTMLDivElement, ListProps>(function List(
  { as: As = 'div', classPrefix, className, size = 'md', bordered, hover, sortable, divider = true, onSort, ...rest }, ref,
) {
  const drag = React.useRef<number | null>(null);
  return (
    <ListContext.Provider value={{ size, sortable, drag, onSort }}>
      <As role="list" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-list', { 'pg-bordered': bordered, 'pg-hover': hover, 'pg-divided': divider }, className)} />
    </ListContext.Provider>
  );
});
export const List = Object.assign(BaseList, { Item: ListItem });

/* Stat */
export interface StatProps extends BaseProps {
  /** Draws a border. */ bordered?: boolean;
  /** Icon beside the figures. */ icon?: React.ReactNode }
const BaseStat = React.forwardRef<HTMLDivElement, StatProps>(function Stat({ as: As = 'div', classPrefix, className, bordered, icon, children, ...rest }, ref) {
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-stat', { 'pg-bordered': bordered }, className)}>
      {icon && <span className="pg-stat-icon">{icon}</span>}
      <dl>{children}</dl>
    </As>
  );
});
const StatValue = React.forwardRef<HTMLElement, BaseProps<HTMLElement> & {
  /** The number to show. */ value?: number;
  /** Intl.NumberFormat options. */ formatOptions?: Intl.NumberFormatOptions }>(function StatValue(
  { as: As = 'dd', classPrefix, className, value, formatOptions, children, ...rest }, ref,
) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-stat-value', className)}>{value !== undefined ? new Intl.NumberFormat(undefined, formatOptions).format(value) : null}{children}</As>;
});
const StatTrend = React.forwardRef<HTMLElement, BaseProps<HTMLElement> & {
  /** Direction of the arrow. */ indicator?: 'up' | 'down';
  /** Look of the trend. */ appearance?: 'default' | 'subtle';
  /** Trend colour. */ color?: Color }>(function StatTrend(
  { as: As = 'span', classPrefix, className, indicator = 'up', appearance = 'default', color = indicator === 'up' ? 'green' : 'red', children, ...rest }, ref,
) {
  return <As {...rest} ref={ref} data-color={color} className={cx(classPrefix ?? 'pg-stat-trend', `pg-stat-trend-${appearance}`, className)}>
    {indicator === 'up' ? <ArrowUp /> : <ArrowDown />}{children}
  </As>;
});
export const Stat = Object.assign(BaseStat, {
  Label: createComponent('StatLabel', 'stat-label', 'dt'),
  Value: StatValue,
  Trend: StatTrend,
  ValueUnit: createComponent('StatValueUnit', 'stat-unit', 'span'),
  HelpText: createComponent('StatHelpText', 'stat-help', 'dd'),
});
export const StatGroup = React.forwardRef<HTMLDivElement, BaseProps & {
  /** Gap between stats. */ spacing?: number;
  /** Stats per row. */ columns?: number }>(function StatGroup(
  { as: As = 'div', classPrefix, className, spacing = 24, columns, style, ...rest }, ref,
) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-stat-group', className)}
    style={{ gap: spacing, ...(columns && { display: 'grid', gridTemplateColumns: `repeat(${columns}, 1fr)` }), ...style }} />;
});

/* Timeline */
export interface TimelineItemProps extends BaseProps<HTMLLIElement> {
  /** Custom marker. */ dot?: React.ReactNode;
  /** Time shown beside the entry. */ time?: React.ReactNode;
  /** Marks the final entry. */ last?: boolean;
  /** Highlights the entry. */ active?: boolean }
const TimelineItem = React.forwardRef<HTMLLIElement, TimelineItemProps>(function TimelineItem(
  { as: As = 'li', classPrefix, className, dot, time, last, active, children, ...rest }, ref,
) {
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-timeline-item', { 'pg-active': active, 'pg-last': last }, className)}>
      <span className={cx('pg-timeline-dot', { 'pg-custom': !!dot })}>{dot}</span>
      {time && <div className="pg-timeline-time">{time}</div>}
      <div className="pg-timeline-content">{children}</div>
    </As>
  );
});
export interface TimelineProps extends BaseProps<HTMLUListElement> {
  /** Side the content sits on. */
  align?: 'left' | 'right' | 'alternate';
  /** Runs left to right. */
  horizontal?: boolean;
  /** Keeps the line going past the last entry. */ endless?: boolean;
  /** Newest first. */ reverse?: boolean;
  /** Says which entry is highlighted. */
  isItemActive?: (index: number, total: number) => boolean;
}
const ACTIVE_FIRST = (index: number) => index === 0;
const ACTIVE_LAST = (index: number, total: number) => index === total - 1;
const BaseTimeline = React.forwardRef<HTMLUListElement, TimelineProps>(function Timeline(
  { as: As = 'ul', classPrefix, className, align = 'left', horizontal, endless, reverse, isItemActive = ACTIVE_LAST, children, ...rest }, ref,
) {
  let items = React.Children.toArray(children) as React.ReactElement<TimelineItemProps>[];
  items = items.map((c, i) => React.cloneElement(c, { active: isItemActive(i, items.length), last: !endless && i === items.length - 1 }));
  if (reverse) items.reverse();
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-timeline', `pg-timeline-${align}`, { 'pg-timeline-horizontal': horizontal, 'pg-timeline-endless': endless }, className)}>{items}</As>;
});
export const Timeline = Object.assign(BaseTimeline, { Item: TimelineItem, ACTIVE_FIRST, ACTIVE_LAST });

/* Progress */
export type ProgressStatus = 'success' | 'fail' | 'active';
export interface ProgressLineProps extends BaseProps {
  /** Progress from 0 to 100. */
  percent?: number;
  /** Where the percentage sits. */ percentPlacement?: 'start' | 'end';
  /** Shows the percentage. */ showInfo?: boolean;
  /** Colours and icon for success, failure or running. */ status?: ProgressStatus;
  /** Colour of the progress. */
  strokeColor?: string;
  /** Thickness of the progress. */ strokeWidth?: number;
  /** Colour of the unfilled part. */ trailColor?: string;
  /** Thickness of the unfilled part. */ trailWidth?: number;
  /** Striped fill. */
  striped?: boolean;
  /** Fills upwards. */ vertical?: boolean;
  /** Several coloured segments instead of one. */
  sections?: Array<{
  /** Progress from 0 to 100. */ percent: number;
  /** Bar colour. */ color?: string;
  /** Text shown with the bar. */ label?: React.ReactNode }>;
}
const statusInfo = (percent: number, status?: ProgressStatus) => (status === 'success' ? <CheckIcon /> : status === 'fail' ? <ErrorIcon /> : `${percent}%`);
const ProgressLine = React.forwardRef<HTMLDivElement, ProgressLineProps>(function ProgressLine(
  { as: As = 'div', classPrefix, className, percent = 0, percentPlacement = 'end', showInfo = true, status, strokeColor, strokeWidth, trailColor, trailWidth, striped, vertical, sections, ...rest }, ref,
) {
  const value = clamp(percent, 0, 100);
  const dim = vertical ? 'height' : 'width';
  const cross = vertical ? 'width' : 'height';
  return (
    <As {...rest} ref={ref} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}
      className={cx(classPrefix ?? 'pg-progress', status && `pg-progress-${status}`, { 'pg-progress-vertical': vertical, 'pg-progress-striped': striped }, className)}>
      {showInfo && percentPlacement === 'start' && <span className="pg-progress-info">{statusInfo(value, status)}</span>}
      <div className="pg-progress-trail" style={{ background: trailColor, [cross]: trailWidth ?? strokeWidth }}>
        {(sections ?? [{ percent: value, color: strokeColor }]).map((s, i) => (
          <div key={i} className="pg-progress-bar" style={{ [dim]: `${s.percent}%`, background: s.color }}>{'label' in s ? s.label as React.ReactNode : null}</div>
        ))}
      </div>
      {showInfo && percentPlacement === 'end' && <span className="pg-progress-info">{statusInfo(value, status)}</span>}
    </As>
  );
});

export interface ProgressCircleProps extends BaseProps {
  /** Progress from 0 to 100. */
  percent?: number;
  /** Size of the opening in degrees. */ gapDegree?: number;
  /** Side of the opening. */ gapPosition?: 'top' | 'bottom' | 'left' | 'right';
  /** Shows the percentage. */
  showInfo?: boolean;
  /** Colours and icon for success, failure or running. */ status?: ProgressStatus;
  /** Width. */ width?: number;
  /** Colour of the progress. */
  strokeColor?: string;
  /** Shape of the line ends. */ strokeLinecap?: 'round' | 'square' | 'butt';
  /** Thickness of the progress. */ strokeWidth?: number;
  /** Colour of the unfilled part. */ trailColor?: string;
  /** Thickness of the unfilled part. */ trailWidth?: number;
  /** Several coloured segments instead of one. */
  sections?: Array<{
  /** Progress from 0 to 100. */ percent: number;
  /** Line colour. */ color?: string }>;
  /** Custom content in the middle. */
  renderInfo?: (percent: number, status?: ProgressStatus) => React.ReactNode;
}
const rotation = { top: -90, right: 0, bottom: 90, left: 180 };
export const ProgressCircle = React.forwardRef<HTMLDivElement, ProgressCircleProps>(function ProgressCircle(
  { as: As = 'div', classPrefix, className, percent = 0, gapDegree = 0, gapPosition = 'top', showInfo = true, status, width = 120, strokeColor, strokeLinecap = 'butt', strokeWidth = 6, trailColor, trailWidth = strokeWidth, sections, renderInfo, style, ...rest }, ref,
) {
  const value = clamp(percent, 0, 100);
  const radius = 50 - Math.max(strokeWidth, trailWidth) / 2;
  // A square, drawn clockwise from the middle of the top edge.
  const length = 8 * radius;
  const square = `M50 ${50 - radius}h${radius}v${2 * radius}h${-2 * radius}v${-2 * radius}Z`;
  const arc = length * (1 - gapDegree / 360);
  const turn = rotation[gapPosition] + 90;
  const gapStart = (length * gapDegree) / 720;
  let offset = 0;
  const ring = { d: square, fill: 'none', strokeLinecap, transform: `rotate(${turn} 50 50)` } as const;
  return (
    <As {...rest} ref={ref} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} style={{ width, height: width, ...style }}
      className={cx(classPrefix ?? 'pg-progress-circle', status && `pg-progress-${status}`, className)}>
      <svg viewBox="0 0 100 100">
        <path {...ring} className="pg-progress-circle-trail" style={{ stroke: trailColor }} strokeWidth={trailWidth} strokeDasharray={`${arc} ${length}`} strokeDashoffset={-gapStart} />
        {(sections ?? [{ percent: value, color: strokeColor }]).map((s, i) => {
          const start = offset; offset += s.percent;
          return s.percent > 0 && <path key={i} {...ring} className="pg-progress-circle-bar" style={{ stroke: s.color }} strokeWidth={strokeWidth}
            strokeDasharray={`${(arc * s.percent) / 100} ${length}`} strokeDashoffset={-gapStart - (arc * start) / 100} />;
        })}
      </svg>
      {showInfo && <span className="pg-progress-info">{renderInfo ? renderInfo(value, status) : statusInfo(value, status)}</span>}
    </As>
  );
});
const BaseProgress = React.forwardRef<HTMLDivElement, ProgressLineProps>((p, ref) => <ProgressLine {...p} ref={ref} />);
export const Progress = Object.assign(BaseProgress, { Line: ProgressLine, Circle: ProgressCircle });

/* Placeholder */
export interface PlaceholderProps extends BaseProps {
  /** Animates the placeholder. */ active?: boolean }
const skeleton = (name: string, render: (p: any) => React.ReactNode) =>
  function Skeleton({ as: As = 'div', classPrefix, className, active, ...props }: any) {
    const { rows, rowHeight, rowMargin, columns, graph, width, height, ...rest } = props;
    return <As {...rest} aria-hidden="true" className={cx(classPrefix ?? `pg-placeholder-${name}`, { 'pg-placeholder-active': active }, className)}>{render(props)}</As>;
  };
const bars = (rows: number, h: number, m: number) => Array.from({ length: rows }, (_, i) => <i key={i} className="pg-bone" style={{ height: h, marginBottom: m, width: i === rows - 1 && rows > 1 ? '60%' : '100%' }} />);
const parts = {
  Paragraph: skeleton('paragraph', ({ rows = 2, rowHeight = 10, rowMargin = 12, graph }) => (
    <>{graph && <i className={cx('pg-bone', 'pg-bone-graph', graph === 'circle' && 'pg-circle')} />}<div>{bars(rows, rowHeight, rowMargin)}</div></>
  )) as React.FC<PlaceholderProps & {
  /** Number of lines or rows. */ rows?: number;
  /** Height of a row. */ rowHeight?: number;
  /** Space between rows. */ rowMargin?: number;
  /** Shows a picture block beside the text. */ graph?: boolean | 'circle' | 'square' | 'image' }>,
  Grid: skeleton('grid', ({ rows = 5, columns = 5, rowHeight = 10, rowMargin = 14 }) =>
    Array.from({ length: columns }, (_, c) => <div key={c}>{bars(rows, rowHeight, rowMargin)}</div>),
  ) as React.FC<PlaceholderProps & {
  /** Number of lines or rows. */ rows?: number;
  /** Number of columns. */ columns?: number;
  /** Height of a row. */ rowHeight?: number;
  /** Space between rows. */ rowMargin?: number }>,
  Graph: skeleton('graph', ({ width = '100%', height = 200 }) => <i className="pg-bone" style={{ width, height }} />) as React.FC<PlaceholderProps & {
  /** Width. */ width?: number | string;
  /** Height. */ height?: number | string }>,
};
const BasePlaceholder = (props: React.ComponentProps<typeof parts.Paragraph>) => <parts.Paragraph {...props} />;
export const Placeholder = Object.assign(BasePlaceholder, parts);

/* EmptyState */
export interface EmptyStateProps extends BaseProps<HTMLDivElement, 'title'> {
  /** Heading. */
  title?: React.ReactNode;
  /** Explanation under the heading. */ description?: React.ReactNode;
  /** Picture above the heading. */ icon?: React.ReactNode;
  /** Overall size. */
  size?: Size;
  /** Alignment. */ align?: 'start' | 'center' | 'end';
  /** Level of the heading element. */ headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}
export const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  { as: As = 'div', classPrefix, className, title, description, icon, size = 'md', align = 'center', headingLevel = 4, children, ...rest }, ref,
) {
  const H = `h${headingLevel}` as React.ElementType;
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-empty', `pg-size-${size}`, `pg-empty-${align}`, className)}>
      <div className="pg-empty-icon">{icon ?? <InboxIcon />}</div>
      {title && <H className="pg-empty-title">{title}</H>}
      {description && <p className="pg-muted">{description}</p>}
      {children && <div className="pg-empty-actions">{children}</div>}
    </As>
  );
});
