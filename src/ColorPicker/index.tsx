import * as React from 'react';
import { cx, useControlled } from '../internal/utils';
import { PickerBaseProps, PickerHandle, PickerShell } from '../Picker/shell';

export interface ColorPickerProps extends Omit<PickerBaseProps, 'caretAs'> {
  /** Current value. */
  value?: string;
  /** Initial value when uncontrolled. */ defaultValue?: string;
  /** Swatches offered in the popup. */
  presets?: string[];
  /** Called with the new value. */
  onChange?: (value: string, event: React.SyntheticEvent) => void;
}
const PRESETS = ['#303742', '#d73e48', '#ff8000', '#e0a800', '#019a62', '#007a8a', '#1d63c9', '#6b45c4', '#8a7b5c', '#faf7f0'];
export const isHex = (v: string) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);
const full = (v: string) => (v.length === 4 ? `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}` : v).toLowerCase();

export const ColorPicker = React.forwardRef<PickerHandle, ColorPickerProps>(function ColorPicker(props, ref) {
  const { value, defaultValue = '', presets = PRESETS, onChange, disabled, readOnly } = props;
  const [color, setColor] = useControlled(value === null ? '' : value, defaultValue);
  const [draft, setDraft] = React.useState<string | null>(null);
  const set = (v: string, e: React.SyntheticEvent) => { if (disabled || readOnly) return; setColor(v); onChange?.(v, e); };
  const swatch = (c: string) => <span className="pg-swatch" style={{ background: c }} />;
  const { onChange: _c, ...shell } = props;
  return (
    <PickerShell {...shell} ref={ref} haspopup="dialog" popupAutoWidth={false} hasValue={!!color} display={<>{swatch(color)} {color}</>}
      onClear={e => set('', e)} onClose={() => { setDraft(null); props.onClose?.(); }}
      popup={() => (
        <div role="dialog" aria-label="Color" className="pg-color">
          <div className="pg-color-grid">{presets.map(c => <button key={c} type="button" className={cx('pg-swatch', { 'pg-active': c.toLowerCase() === color.toLowerCase() })} style={{ background: c }} aria-label={c} onClick={e => { setDraft(null); set(c, e); }} />)}</div>
          <div className="pg-color-custom">
            <input type="color" aria-label="Custom color" value={isHex(color) ? full(color) : '#000000'} onChange={e => { setDraft(null); set(e.target.value, e); }} />
            <input className="pg-input pg-size-sm" aria-label="Hex value" placeholder="#000000" value={draft ?? color} onChange={e => { setDraft(e.target.value); if (isHex(e.target.value)) set(e.target.value, e); }} />
          </div>
        </div>
      )} />
  );
});
