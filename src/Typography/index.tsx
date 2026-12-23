import * as React from 'react';
import { cx, Color, toCss } from '../internal/utils';
import { BaseProps, createComponent } from '../internal/component';
import { ExternalIcon } from '../internal/icons';

export interface TextProps extends BaseProps<HTMLElement, 'color'> {
  /** A palette name or any CSS colour. */
  color?: Color | string;
  /** A named step or a font size. */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | number | string;
  /** Softer colour for secondary text. */
  muted?: boolean;
  /** CSS text-transform. */
  transform?: 'uppercase' | 'lowercase' | 'capitalize';
  /** Text alignment. */
  align?: 'left' | 'center' | 'right' | 'justify';
  /** Font weight. */
  weight?: 'thin' | 'light' | 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';
  /** Clamp to this many lines. */
  maxLines?: number;
}
const sizes: Record<string, string> = { sm: '.8rem', md: '.9rem', lg: '1.1rem', xl: '1.35rem', xxl: '1.7rem' };
const weights = { thin: 100, light: 300, regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800 };
const palette = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'violet'];

export const Text = React.forwardRef<HTMLElement, TextProps>(function Text(
  { as: As = 'p', classPrefix, className, color, size, muted, transform, align, weight, maxLines, style, ...rest }, ref,
) {
  return <As {...rest} ref={ref}
    className={cx(classPrefix ?? 'pg-text', { 'pg-muted': muted, 'pg-clamp': maxLines }, className)}
    style={{
      color: color && palette.includes(color) ? `var(--pg-${color})` : color,
      fontSize: typeof size === 'string' ? sizes[size] ?? size : toCss(size),
      textTransform: transform, textAlign: align, fontWeight: weight && weights[weight],
      WebkitLineClamp: maxLines, ...style,
    }} />;
});

export interface HeadingProps extends BaseProps<HTMLHeadingElement> {
  /** Heading level, 1 to 6. */ level?: 1 | 2 | 3 | 4 | 5 | 6 }
export const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(function Heading(
  { level = 3, as: As = `h${level}` as React.ElementType, classPrefix, className, ...rest }, ref,
) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-heading', `pg-h${level}`, className)} />;
});

export const HeadingGroup = createComponent('HeadingGroup', 'heading-group', 'hgroup');

export interface HighlightProps extends BaseProps {
  /** Text or texts to mark. */
  query?: string | string[];
  /** Custom element for each match. */
  renderMark?: (match: string, index: number) => React.ReactNode;
  /** Text to search. */
  children?: React.ReactNode;
}
export const highlight = (text: string, query?: string | string[], renderMark?: HighlightProps['renderMark']): React.ReactNode => {
  const words = ([] as string[]).concat(query ?? []).filter(Boolean).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!words.length) return text;
  return text.split(new RegExp(`(${words.join('|')})`, 'gi')).map((part, i) =>
    i % 2 ? <React.Fragment key={i}>{renderMark ? renderMark(part, i) : <mark className="pg-mark">{part}</mark>}</React.Fragment> : part);
};
export const Highlight = React.forwardRef<HTMLDivElement, HighlightProps>(function Highlight(
  { as: As = 'div', classPrefix, className, query, renderMark, children, ...rest }, ref,
) {
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-highlight', className)}>
      {React.Children.map(children, c => (typeof c === 'string' ? highlight(c, query, renderMark) : c))}
    </As>
  );
});

export interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'color'> {
  /** Element or component to render, e.g. a router link. */
  as?: React.ElementType;
  /** Replaces the base CSS class. */
  classPrefix?: string;
  /** Icon used instead of the default one. */
  anchorIcon?: React.ReactNode;
  /** When the underline shows. */
  underline?: 'always' | 'hover' | 'not-hover' | 'never';
  /** Opens in a new tab. */
  external?: boolean;
  /** Shows an icon after the text. */
  showAnchorIcon?: boolean;
  /** Removes the link target. */
  disabled?: boolean;
}
export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { as: As = 'a', classPrefix, className, anchorIcon, underline = 'hover', external, showAnchorIcon, disabled, href, children, ...rest }, ref,
) {
  return (
    <As {...(external && { target: '_blank', rel: 'noopener noreferrer' })} {...rest} ref={ref} href={disabled ? undefined : href}
      aria-disabled={disabled || undefined} className={cx(classPrefix ?? 'pg-link', `pg-underline-${underline}`, className)}>
      {children}
      {showAnchorIcon && (anchorIcon ?? <ExternalIcon />)}
    </As>
  );
});

export const Kbd = React.forwardRef<HTMLElement, BaseProps<HTMLElement> & {
  /** Key cap size. */ size?: 'xs' | 'sm' | 'md' | 'lg' }>(function Kbd(
  { as: As = 'kbd', classPrefix, className, size, ...rest }, ref,
) {
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-kbd', size && `pg-size-${size}`, className)} />;
});

export const VisuallyHidden = createComponent('VisuallyHidden', 'sr-only', 'span');

export interface ImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'placeholder'> {
  /** Element or component to render. */
  as?: React.ElementType;
  /** Replaces the base CSS class. */
  classPrefix?: string;
  /** Adds a border. */
  bordered?: boolean;
  /** Crops to a circle. */ circle?: boolean;
  /** Rounds the corners. */ rounded?: boolean;
  /** Adds a shadow. */ shaded?: boolean;
  /** Enlarges on hover. */ zoomed?: boolean;
  /** Shown when `src` fails to load. */
  fallbackSrc?: string;
  /** CSS object-fit. */
  fit?: React.CSSProperties['objectFit'];
  /** CSS object-position. */
  position?: React.CSSProperties['objectPosition'];
  /** Shown until the image loads. */
  placeholder?: React.ReactNode;
}
export const Image = React.forwardRef<HTMLImageElement, ImageProps>(function Image(
  { as: As = 'img', classPrefix, className, bordered, circle, rounded, shaded, zoomed, fallbackSrc, fit, position, placeholder, src, alt = '', style, onError, onLoad, ...rest }, ref,
) {
  const [state, setState] = React.useState<'loading' | 'ok' | 'error'>('loading');
  React.useEffect(() => setState('loading'), [src]);
  return (
    <>
      {placeholder && state === 'loading' && <span className="pg-image-placeholder">{placeholder}</span>}
      <As {...rest} ref={ref} alt={alt} src={state === 'error' && fallbackSrc ? fallbackSrc : src}
        onError={(e: React.SyntheticEvent<HTMLImageElement>) => { setState('error'); onError?.(e); }}
        onLoad={(e: React.SyntheticEvent<HTMLImageElement>) => { setState(s => (s === 'error' ? s : 'ok')); onLoad?.(e); }}
        style={{ objectFit: fit, objectPosition: position, ...style }}
        className={cx(classPrefix ?? 'pg-image', { 'pg-bordered': bordered, 'pg-circle': circle, 'pg-rounded': rounded, 'pg-shaded': shaded, 'pg-zoomed': zoomed }, className)} />
    </>
  );
});
