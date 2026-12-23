import * as React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { cx, useEvent } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { CloseIcon, ErrorIcon, InfoIcon, SuccessIcon, WarningIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';

export interface LoaderProps extends BaseProps<HTMLDivElement, 'content'> {
  /** Centres it in the parent. */
  center?: boolean;
  /** Dims the parent behind it. */ backdrop?: boolean;
  /** White, for dark backgrounds. */ inverse?: boolean;
  /** Puts the text under the spinner. */ vertical?: boolean;
  /** Text beside the spinner. */
  content?: React.ReactNode;
  /** How fast it turns, or paused. */ speed?: 'fast' | 'normal' | 'slow' | 'paused';
  /** Spinner size. */ size?: 'xs' | 'sm' | 'md' | 'lg';
}
export const Loader = React.forwardRef<HTMLDivElement, LoaderProps>(function Loader(
  { as: As = 'div', classPrefix, className, center, backdrop, inverse, vertical, content, speed = 'normal', size = 'sm', ...rest }, ref,
) {
  const { locale } = useCustom();
  return (
    <As role="status" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-loader', `pg-loader-${size}`, `pg-loader-${speed}`, { 'pg-loader-center': center || backdrop, 'pg-loader-backdrop': backdrop, 'pg-loader-inverse': inverse, 'pg-loader-vertical': vertical }, className)}>
      <span className="pg-spinner" aria-hidden="true" />
      {content ? <span>{content}</span> : <span className="pg-sr-only">{locale.loading}</span>}
    </As>
  );
});

export type MessageType = 'info' | 'success' | 'warning' | 'error';
const typeIcons = { info: InfoIcon, success: SuccessIcon, warning: WarningIcon, error: ErrorIcon };

export interface MessageProps extends BaseProps<HTMLDivElement, 'onClose'> {
  /** Kind of message; sets colour and icon. */
  type?: MessageType;
  /** Draws a border. */ bordered?: boolean;
  /** Centres the content. */ centered?: boolean;
  /** Shows a close button. */ closable?: boolean;
  /** Milliseconds before closing itself; 0 keeps it open. */
  duration?: number;
  /** Heading line. */
  header?: React.ReactNode;
  /** Shows the type icon. */ showIcon?: boolean;
  /** Spans the full width without side borders. */ full?: boolean;
  /** Called when it is closed. */
  onClose?: (event?: React.MouseEvent) => void;
}
function useAutoClose(duration: number, close: () => void) {
  const [hidden, setHidden] = React.useState(false);
  const done = useEvent(() => { setHidden(true); close(); });
  React.useEffect(() => {
    if (!duration) return;
    const t = setTimeout(done, duration);
    return () => clearTimeout(t);
  }, [duration, done]);
  return [hidden, setHidden] as const;
}
export const Message = React.forwardRef<HTMLDivElement, MessageProps>(function Message(
  { as: As = 'div', classPrefix, className, type = 'info', bordered, centered, closable, duration = 0, header, showIcon, full, onClose, children, ...rest }, ref,
) {
  const { locale } = useCustom();
  const [hidden, setHidden] = useAutoClose(duration, () => onClose?.());
  const Icon = typeIcons[type];
  if (hidden) return null;
  return (
    <As role="alert" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-message', `pg-message-${type}`, { 'pg-bordered': bordered, 'pg-centered': centered, 'pg-full': full }, className)}>
      {showIcon && <Icon className="pg-message-icon" />}
      <div className="pg-message-content">{header && <div className="pg-message-header">{header}</div>}<div>{children}</div></div>
      {closable && <button type="button" className="pg-close" aria-label={locale.close} onClick={e => { setHidden(true); onClose?.(e); }}><CloseIcon /></button>}
    </As>
  );
});

export interface NotificationProps extends Omit<MessageProps, 'bordered' | 'centered' | 'full' | 'showIcon' | 'type'> {
  /** Kind of notice; sets the icon. */ type?: MessageType }
export const Notification = React.forwardRef<HTMLDivElement, NotificationProps>(function Notification(
  { as: As = 'div', classPrefix, className, header, duration = 4500, closable, type, onClose, children, ...rest }, ref,
) {
  const { locale } = useCustom();
  const [hidden, setHidden] = useAutoClose(duration, () => onClose?.());
  const Icon = type && typeIcons[type];
  if (hidden) return null;
  return (
    <As role="alert" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-notification', 'pg-glass', type && `pg-message-${type}`, className)}>
      {Icon && <Icon className="pg-message-icon" />}
      <div className="pg-message-content">{header && <div className="pg-message-header">{header}</div>}<div>{children}</div></div>
      {closable && <button type="button" className="pg-close" aria-label={locale.close} onClick={e => { setHidden(true); onClose?.(e); }}><CloseIcon /></button>}
    </As>
  );
});

/* toaster */
export type ToastPlacement = 'topCenter' | 'bottomCenter' | 'topStart' | 'topEnd' | 'bottomStart' | 'bottomEnd';
export interface ToastOptions {
  /** Screen edge to show at. */ placement?: ToastPlacement;
  /** Milliseconds before it closes; 0 keeps it. */ duration?: number;
  /** Where to mount it. */ container?: HTMLElement | (() => HTMLElement) }
export interface Toaster {
  /** Shows a message and returns its key. */
  push: (message: React.ReactElement, options?: ToastOptions) => string;
  /** Closes one message. */
  remove: (key: string) => void;
  /** Closes all messages. */
  clear: () => void;
}

export function createToaster(): Toaster {
  type Item = {
  /** Identifies the message. */ key: string;
  /** Content to show. */ node: React.ReactElement;
  /** Screen edge. */ placement: ToastPlacement;
  /** Milliseconds before it closes. */ duration?: number };
  let items: Item[] = [];
  let root: Root | null = null;
  let host: HTMLElement | null = null;
  let seq = 0;
  const render = () => {
    if (!root) return;
    const placements = Array.from(new Set(items.map(i => i.placement)));
    flushSync(() => root!.render(
      <>{placements.map(p => (
        <div key={p} className={`pg-toasts pg-toasts-${p}`}>
          {items.filter(i => i.placement === p).map(i => <ToastItem key={i.key} duration={i.duration} node={i.node} remove={() => api.remove(i.key)} />)}
        </div>
      ))}</>,
    ));
  };
  const api: Toaster = {
    push(node, options = {}) {
      const key = `pg-toast-${++seq}`;
      if (typeof document === 'undefined') return key;
      const target = typeof options.container === 'function' ? options.container() : options.container ?? document.body;
      if (!root || !host?.isConnected) {
        host = target.appendChild(document.createElement('div'));
        root = createRoot(host);
      }
      items = [...items, { key, node, placement: options.placement ?? 'topCenter', duration: options.duration }];
      queueMicrotask(render);
      return key;
    },
    remove(key) { items = items.filter(i => i.key !== key); queueMicrotask(render); },
    clear() { items = []; queueMicrotask(render); },
  };
  return api;
}

function ToastItem({ node, remove, duration }: {
  /** Content to show. */ node: React.ReactElement;
  /** Closes it. */ remove: () => void;
  /** Milliseconds before it closes. */ duration?: number }) {
  const props = node.props as {
  /** Milliseconds before it closes. */ duration?: number;
  /** Kind of message. */ type?: string;
  /** Called when it closes. */ onClose?: (e?: React.MouseEvent) => void };
  const ms = duration ?? props.duration ?? (node.type === Notification ? 4500 : 2000);
  const close = useEvent((e?: React.MouseEvent) => { props.onClose?.(e); remove(); });
  React.useEffect(() => {
    if (!ms) return;
    const t = setTimeout(() => close(), ms);
    return () => clearTimeout(t);
  }, [ms, close]);
  return React.cloneElement(node as React.ReactElement<Record<string, unknown>>, { duration: 0, onClose: close });
}

export const toaster = createToaster();
export const useToaster = () => toaster;
