import * as React from 'react';
import { createPortal } from 'react-dom';
import { cx, Placement, Size, toCss, useControlled, useEvent, mergeRefs } from '../internal/utils';
import { BaseProps, createComponent } from '../internal/component';
import { Popup } from '../internal/popup';
import { CloseIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { Button } from '../Button';

/* Tooltip, Popover, Whisper */
export interface TooltipProps extends BaseProps { placement?: Placement; visible?: boolean; arrow?: boolean }
export const Tooltip = React.forwardRef<HTMLDivElement, TooltipProps>(function Tooltip(
  { as: As = 'div', classPrefix, className, placement: _p, visible, arrow = true, ...rest }, ref,
) {
  return <As role="tooltip" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-tooltip', { 'pg-arrow': arrow, 'pg-visible': visible }, className)} />;
});

export interface PopoverProps extends BaseProps<HTMLDivElement, 'title'> { title?: React.ReactNode; visible?: boolean; full?: boolean; arrow?: boolean }
export const Popover = React.forwardRef<HTMLDivElement, PopoverProps>(function Popover(
  { as: As = 'div', classPrefix, className, title, visible, full, arrow = true, children, ...rest }, ref,
) {
  return (
    <As role="dialog" {...rest} ref={ref} className={cx(classPrefix ?? 'pg-popover', 'pg-glass', { 'pg-full': full, 'pg-arrow': arrow, 'pg-visible': visible }, className)}>
      {title && <div className="pg-popover-title">{title}</div>}
      {children}
    </As>
  );
});

export type TriggerName = 'click' | 'hover' | 'focus' | 'active' | 'contextMenu';
export interface WhisperHandle { open: () => void; close: () => void }
export interface WhisperProps {
  trigger?: TriggerName | TriggerName[] | 'none';
  placement?: Placement;
  speaker: React.ReactElement | ((props: { onClose: () => void }, ref: React.Ref<HTMLDivElement>) => React.ReactElement);
  open?: boolean; defaultOpen?: boolean;
  delay?: number; delayOpen?: number; delayClose?: number;
  /** Keep open while the pointer is over the speaker. */
  enterable?: boolean;
  disabled?: boolean; readOnly?: boolean; plaintext?: boolean;
  rootClose?: boolean;
  container?: HTMLElement | (() => HTMLElement);
  onOpen?: () => void; onClose?: () => void;
  children: React.ReactElement;
}
export const Whisper = React.forwardRef<WhisperHandle, WhisperProps>(function Whisper(
  { trigger = ['hover', 'focus'], placement = 'right', speaker, open, defaultOpen = false, delay, delayOpen = delay ?? 0, delayClose = delay ?? 80, enterable, disabled, readOnly, plaintext, rootClose = true, container, onOpen, onClose, children }, ref,
) {
  const [shown, setShown] = useControlled(open, defaultOpen);
  const anchor = React.useRef<HTMLElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = React.useId();
  const set = useEvent((next: boolean, wait: number = 0) => {
    clearTimeout(timer.current);
    if (next && (disabled || readOnly || plaintext)) return;
    const run = () => { if (next !== shown) { setShown(next); (next ? onOpen : onClose)?.(); } };
    if (wait) timer.current = setTimeout(run, wait); else run();
  });
  React.useEffect(() => () => clearTimeout(timer.current), []);
  React.useImperativeHandle(ref, () => ({ open: () => set(true), close: () => set(false) }), [set]);

  const has = (t: TriggerName) => trigger !== 'none' && ([] as TriggerName[]).concat(trigger).includes(t);
  const child = React.Children.only(children) as React.ReactElement<any>;
  const chain = (name: string, fn: (e: any) => void) => (e: any) => { child.props[name]?.(e); fn(e); };
  const events: Record<string, unknown> = {};
  if (has('click')) events.onClick = chain('onClick', () => set(!shown));
  if (has('active')) events.onClick = chain('onClick', () => set(true));
  if (has('contextMenu')) events.onContextMenu = chain('onContextMenu', e => { e.preventDefault(); set(true); });
  if (has('hover')) {
    events.onMouseEnter = chain('onMouseEnter', () => set(true, delayOpen));
    events.onMouseLeave = chain('onMouseLeave', () => set(false, delayClose));
  }
  if (has('focus')) {
    events.onFocus = chain('onFocus', () => set(true, delayOpen));
    events.onBlur = chain('onBlur', () => set(false, delayClose));
  }
  const childRef = (child.props.ref ?? (child as any).ref) as React.Ref<HTMLElement> | undefined;
  const content = typeof speaker === 'function' ? speaker({ onClose: () => set(false) }, null as never) : speaker;
  return (
    <>
      {React.cloneElement(child, { ...events, ref: mergeRefs(anchor, childRef), 'aria-describedby': shown ? id : child.props['aria-describedby'] })}
      <Popup anchor={anchor} open={shown} placement={placement} container={container} id={id}
        onDismiss={reason => { if (reason === 'escape' || rootClose) set(false); }}
        onMouseEnter={() => { if (enterable) clearTimeout(timer.current); }}
        onMouseLeave={() => { if (enterable && has('hover')) set(false, delayClose); }}>
        {content}
      </Popup>
    </>
  );
});

/* Modal and Drawer */
const stack: symbol[] = [];
let locks = 0;
let previousOverflow = '';
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Focus trap, Escape, scroll lock and focus restore for dialogs. */
export function useDialogBehaviour(open: boolean, ref: React.RefObject<HTMLElement | null>, keyboard: boolean, onEscape: (e: React.SyntheticEvent) => void) {
  const escape = useEvent(onEscape);
  const acceptsKeys = useEvent(() => keyboard);
  React.useEffect(() => {
    if (!open) return;
    const me = Symbol();
    stack.push(me);
    const before = document.activeElement as HTMLElement | null;
    if (locks++ === 0) { previousOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me || e.defaultPrevented) return;
      if (e.key === 'Escape' && acceptsKeys()) { e.preventDefault(); escape(e as never); }
      if (e.key === 'Tab' && ref.current) {
        const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE));
        const first = items[0], last = items[items.length - 1];
        const active = document.activeElement;
        if (!items.length) e.preventDefault();
        else if (e.shiftKey && (active === first || active === ref.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      stack.splice(stack.indexOf(me), 1);
      if (--locks === 0) document.body.style.overflow = previousOverflow;
      before?.focus?.();
    };
  }, [open, ref, escape, acceptsKeys]);
}

interface ModalCtx { close: (e: React.SyntheticEvent) => void; titleId: string; bodyFill?: boolean; closeButton?: React.ReactNode | boolean }
const ModalContext = React.createContext<ModalCtx | null>(null);

export interface ModalProps extends Omit<BaseProps, 'role'> {
  open?: boolean;
  onClose?: (event: React.SyntheticEvent) => void;
  onOpen?: () => void; onExited?: () => void;
  size?: Size | 'full' | number | string;
  /** Show a backdrop; `'static'` keeps the dialog open when it is clicked. */
  backdrop?: boolean | 'static';
  backdropClassName?: string;
  keyboard?: boolean;
  role?: 'dialog' | 'alertdialog';
  centered?: boolean; overflow?: boolean; bodyFill?: boolean;
  closeButton?: React.ReactNode | boolean;
  animation?: boolean; animationTimeout?: number;
  dialogClassName?: string; dialogStyle?: React.CSSProperties; dialogAs?: React.ElementType;
  isDrawer?: boolean; full?: boolean;
  container?: HTMLElement | (() => HTMLElement);
}
const BaseModal = React.forwardRef<HTMLDivElement, ModalProps>(function Modal(
  { as: As = 'div', classPrefix, className, open, onClose, onOpen, onExited, size = 'sm', backdrop = true, backdropClassName, keyboard = true, role = 'dialog', centered, overflow = true, bodyFill, closeButton = true, animation = true, animationTimeout = 300, dialogClassName, dialogStyle, dialogAs: Dialog = 'div', isDrawer, full, container, children, style, ...rest }, ref,
) {
  const dialog = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();
  const close = useEvent((e: React.SyntheticEvent) => onClose?.(e));
  useDialogBehaviour(!!open, dialog, keyboard, close);
  const was = React.useRef(false);
  React.useEffect(() => {
    if (open && !was.current) onOpen?.();
    if (!open && was.current) onExited?.();
    was.current = !!open;
  });
  if (!open || typeof document === 'undefined') return null;
  const named = typeof size === 'string' && ['xs', 'sm', 'md', 'lg', 'full'].includes(size);
  const target = typeof container === 'function' ? container() : container ?? document.body;
  return createPortal(
    <ModalContext.Provider value={{ close, titleId, bodyFill, closeButton }}>
      <As {...rest} ref={ref} style={{ '--pg-anim': animation ? `${animationTimeout}ms` : '0ms', ...style }}
        className={cx(classPrefix ?? 'pg-modal-wrap', { 'pg-modal-centered': centered, 'pg-modal-no-backdrop': !backdrop, 'pg-modal-scroll-body': overflow }, className)}>
        {backdrop && <div className={cx('pg-backdrop', backdropClassName)} />}
        <div className="pg-modal-pane" onMouseDown={e => { if (e.target === e.currentTarget && backdrop === true) close(e); }}>
          <Dialog ref={mergeRefs(dialog)} role={role} aria-modal="true" aria-labelledby={titleId} tabIndex={-1} style={{ ...(!named && !isDrawer && { width: toCss(size) }), ...dialogStyle }}
            className={cx(isDrawer ? 'pg-drawer' : 'pg-modal', 'pg-glass', named && `pg-modal-${full ? 'full' : size}`, full && 'pg-modal-full', dialogClassName)}>
            {children}
          </Dialog>
        </div>
      </As>
    </ModalContext.Provider>,
    target,
  );
});

export interface ModalHeaderProps extends BaseProps { closeButton?: React.ReactNode | boolean; onClose?: (e: React.MouseEvent) => void }
const ModalHeader = React.forwardRef<HTMLDivElement, ModalHeaderProps>(function ModalHeader(
  { as: As = 'div', classPrefix, className, closeButton, onClose, children, ...rest }, ref,
) {
  const ctx = React.useContext(ModalContext);
  const { locale } = useCustom();
  const button = closeButton ?? ctx?.closeButton ?? true;
  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-modal-header', className)}>
      <div className="pg-modal-heading">{children}</div>
      {button !== false && <button type="button" className="pg-close" aria-label={locale.close} onClick={e => { onClose?.(e); ctx?.close(e); }}>{button === true ? <CloseIcon /> : button}</button>}
    </As>
  );
});
const ModalTitle = React.forwardRef<HTMLHeadingElement, BaseProps<HTMLHeadingElement>>(function ModalTitle(
  { as: As = 'h4', classPrefix, className, ...rest }, ref,
) {
  const ctx = React.useContext(ModalContext);
  return <As id={ctx?.titleId} {...rest} ref={ref} className={cx(classPrefix ?? 'pg-modal-title', className)} />;
});
const ModalBody = React.forwardRef<HTMLDivElement, BaseProps>(function ModalBody({ as: As = 'div', classPrefix, className, ...rest }, ref) {
  const ctx = React.useContext(ModalContext);
  return <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-modal-body', { 'pg-fill': ctx?.bodyFill }, className)} />;
});
const ModalFooter = createComponent('ModalFooter', 'modal-footer');
const ModalDialog = createComponent('ModalDialog', 'modal', 'div', { role: 'dialog' });
export const Modal = Object.assign(BaseModal, { Header: ModalHeader, Title: ModalTitle, Body: ModalBody, Footer: ModalFooter, Dialog: ModalDialog });

export interface DrawerProps extends Omit<ModalProps, 'size'> { placement?: 'top' | 'bottom' | 'left' | 'right'; size?: ModalProps['size'] }
const BaseDrawer = React.forwardRef<HTMLDivElement, DrawerProps>(function Drawer({ placement = 'right', size = 'sm', dialogClassName, dialogStyle, ...rest }, ref) {
  const vertical = placement === 'top' || placement === 'bottom';
  const custom = !['xs', 'sm', 'md', 'lg', 'full'].includes(String(size));
  return <Modal {...rest} ref={ref} size={size} isDrawer dialogClassName={cx(`pg-drawer-${placement}`, dialogClassName)}
    dialogStyle={{ ...(custom && { [vertical ? 'height' : 'width']: toCss(size) }), ...dialogStyle }} />;
});
export const Drawer = Object.assign(BaseDrawer, {
  Header: ModalHeader, Title: ModalTitle, Body: ModalBody, Footer: ModalFooter,
  Actions: createComponent('DrawerActions', 'drawer-actions'),
});

/* useDialog */
export interface DialogOptions { title?: React.ReactNode; okText?: React.ReactNode; cancelText?: React.ReactNode; severity?: 'error' | 'warning' }
export function useDialog() {
  const show = useEvent((kind: 'alert' | 'confirm' | 'prompt', message: React.ReactNode, options: DialogOptions & { defaultValue?: string } = {}) =>
    new Promise<unknown>(resolve => {
      import('react-dom/client').then(({ createRoot }) => {
        const host = document.body.appendChild(document.createElement('div'));
        const root = createRoot(host);
        const done = (value: unknown) => { root.unmount(); host.remove(); resolve(value); };
        root.render(<PromptDialog kind={kind} message={message} options={options} done={done} />);
      });
    }));
  return React.useMemo(() => ({
    alert: (message: React.ReactNode, options?: DialogOptions) => show('alert', message, options) as Promise<void>,
    confirm: (message: React.ReactNode, options?: DialogOptions) => show('confirm', message, options) as Promise<boolean>,
    prompt: (message: React.ReactNode, options?: DialogOptions & { defaultValue?: string }) => show('prompt', message, options) as Promise<string | null>,
  }), [show]);
}
function PromptDialog({ kind, message, options, done }: { kind: 'alert' | 'confirm' | 'prompt'; message: React.ReactNode; options: DialogOptions & { defaultValue?: string }; done: (v: unknown) => void }) {
  const { locale } = useCustom();
  const [value, setValue] = React.useState(options.defaultValue ?? '');
  const cancel = () => done(kind === 'prompt' ? null : kind === 'confirm' ? false : undefined);
  const ok = () => done(kind === 'prompt' ? value : kind === 'confirm' ? true : undefined);
  return (
    <Modal open onClose={cancel} size="xs" role="alertdialog" backdrop="static">
      <Modal.Header><Modal.Title>{options.title ?? locale.confirm}</Modal.Title></Modal.Header>
      <Modal.Body>
        <form id="pg-dialog-form" onSubmit={e => { e.preventDefault(); ok(); }}>
          <p>{message}</p>
          {kind === 'prompt' && <input className="pg-input" autoFocus aria-label={typeof message === 'string' ? message : 'value'} value={value} onChange={e => setValue(e.target.value)} />}
        </form>
      </Modal.Body>
      <Modal.Footer>
        {kind !== 'alert' && <Button onClick={cancel}>{options.cancelText ?? locale.cancel}</Button>}
        <Button appearance="primary" color={options.severity === 'error' ? 'red' : undefined} type="submit" form="pg-dialog-form">{options.okText ?? locale.ok}</Button>
      </Modal.Footer>
    </Modal>
  );
}
