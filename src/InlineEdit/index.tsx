import * as React from 'react';
import { cx, useControlled } from '../internal/utils';
import { useCustom } from '../CustomProvider';
import { Button } from '../Button';
import { Input } from '../Input';

export interface InlineEditProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'children'> {
  value?: any; defaultValue?: any;
  disabled?: boolean;
  placeholder?: string;
  showControls?: boolean;
  /** Custom editor. Receives value, onChange and autoFocus. */
  children?: (props: { value: any; onChange: (value: any) => void; autoFocus: boolean }, ref: React.Ref<any>) => React.ReactNode;
  onChange?: (value: any, event?: React.SyntheticEvent) => void;
  onSave?: (event: React.SyntheticEvent) => void;
  onCancel?: (event?: React.SyntheticEvent) => void;
  onEdit?: (event: React.SyntheticEvent) => void;
}
export const InlineEdit = React.forwardRef<HTMLDivElement, InlineEditProps>(function InlineEdit(
  { value, defaultValue = '', disabled, placeholder = 'Click to edit', showControls = true, children, className, onChange, onSave, onCancel, onEdit, ...rest }, ref,
) {
  const { locale } = useCustom();
  const [current, setCurrent] = useControlled(value, defaultValue);
  const [draft, setDraft] = React.useState<any>(null);
  const [editing, setEditing] = React.useState(false);
  const editor = React.useRef<any>(null);
  const change = (v: any) => setDraft(v);
  const save = (e: React.SyntheticEvent) => { setEditing(false); if (draft !== current) { setCurrent(draft); onChange?.(draft, e); } onSave?.(e); };
  const cancel = (e?: React.SyntheticEvent) => { setEditing(false); onCancel?.(e); };
  const edit = (e: React.SyntheticEvent) => { if (disabled) return; setDraft(current); setEditing(true); onEdit?.(e); };
  return (
    <div {...rest} ref={ref} className={cx('pg-inline-edit', className)}>
      {!editing
        ? <button type="button" className="pg-inline-view" disabled={disabled} onClick={edit}>{current === '' || current == null ? <span className="pg-muted">{placeholder}</span> : String(current)}</button>
        : <span className="pg-inline-form" onKeyDown={e => { if (e.key === 'Enter' && !(e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); save(e); } if (e.key === 'Escape') { e.stopPropagation(); cancel(e); } }}
            onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) save(e); }}>
            {children ? children({ value: draft, onChange: change, autoFocus: true }, editor) : <Input autoFocus value={draft ?? ''} onChange={change} />}
            {showControls && <>
              <Button size="sm" appearance="primary" onClick={save}>{locale.save}</Button>
              <Button size="sm" onClick={cancel}>{locale.cancel}</Button>
            </>}
          </span>}
    </div>
  );
});
