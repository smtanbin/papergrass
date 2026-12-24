import * as React from 'react';
import { cx, textOf, useControlled, mergeRefs } from '../internal/utils';
import { Popup } from '../internal/popup';
import { CheckIcon, CloseIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { highlight } from '../Typography';
import { PickerBaseProps, PickerHandle, PickerShell, SearchBox } from './shell';

export type { PickerBaseProps, PickerHandle } from './shell';

export type Item = Record<string, any>;
export interface DataProps {
  /** The items. */
  data: readonly any[];
  /** Field holding each item's text. */
  labelKey?: string;
  /** Field holding each item's value. */ valueKey?: string;
  /** Field holding child items. */ childrenKey?: string;
  /** Items that cannot be picked. */
  disabledItemValues?: readonly any[];
}
export interface ListPickerProps extends PickerBaseProps, DataProps {
  /** Shows a search box. */
  searchable?: boolean;
  /** Field used to group the options. */
  groupBy?: string;
  /** Orders the items; called for groups and for items. */
  sort?: (isGroup: boolean) => (a: any, b: any) => number;
  /** Custom filter. */
  searchBy?: (keyword: string, label: React.ReactNode, item: any) => boolean;
  /** Custom content of an item. */
  renderMenuItem?: (label: React.ReactNode, item: any) => React.ReactNode;
  /** Custom group heading. */
  renderMenuGroup?: (title: React.ReactNode, group: any) => React.ReactNode;
  /** Wraps the whole list. */
  renderMenu?: (menu: React.ReactNode) => React.ReactNode;
  /** RSuite 6 names for `renderMenuItem`, `renderMenuGroup`, `renderMenu` and `menuMaxHeight`. */
  renderOption?: (label: React.ReactNode, item: any) => React.ReactNode;
  /** Custom group heading. */
  renderOptionGroup?: (title: React.ReactNode, group: any) => React.ReactNode;
  /** Wraps the listbox. */
  renderListbox?: (listbox: React.ReactNode) => React.ReactNode;
  /** Tallest the list grows. */
  listboxMaxHeight?: number;
  /** Extra CSS class for the list. */
  menuClassName?: string;
  /** Styles for the list. */ menuStyle?: React.CSSProperties;
  /** Tallest the list grows. */ menuMaxHeight?: number;
  /** Accepted for React Suite compatibility; has no effect. */
  menuAutoWidth?: boolean;
  /** Called when an item is picked. */
  onSelect?: (value: any, item: any, event: React.SyntheticEvent) => void;
  /** Called with the search text. */
  onSearch?: (keyword: string, event?: React.SyntheticEvent) => void;
  /** Called when a group heading is clicked. */
  onGroupTitleClick?: (event: React.MouseEvent) => void;
}

export interface Option {
  /** Text of the item. */ label: React.ReactNode;
  /** Current value. */ value: any;
  /** Blocks input. */ disabled: boolean;
  /** Group it belongs to. */ group?: string;
  /** The original item. */ item: any }

export function toOptions(data: readonly any[], { labelKey = 'label', valueKey = 'value', disabledItemValues = [] }: Partial<DataProps>, groupBy?: string): Option[] {
  return data.map(raw => {
    const item = typeof raw === 'object' && raw !== null ? raw : { [labelKey]: raw, [valueKey]: raw };
    return { label: item[labelKey], value: item[valueKey], disabled: disabledItemValues.includes(item[valueKey]), group: groupBy ? item[groupBy] : undefined, item };
  });
}

export function filterOptions(options: Option[], keyword: string, searchBy?: ListPickerProps['searchBy']) {
  if (!keyword) return options;
  const q = keyword.toLowerCase();
  return options.filter(o => (searchBy ? searchBy(keyword, o.label, o.item) : (textOf(o.label) || String(o.value)).toLowerCase().includes(q)));
}

function arrange(options: Option[], groupBy?: string, sort?: ListPickerProps['sort']) {
  let list = sort ? [...options].sort((a, b) => sort(false)(a.item, b.item)) : options;
  if (!groupBy) return list;
  const groups = Array.from(new Set(list.map(o => o.group ?? '')));
  if (sort) groups.sort((a, b) => sort(true)({ groupTitle: a }, { groupTitle: b }));
  list = groups.flatMap(g => list.filter(o => (o.group ?? '') === g));
  return list;
}

/** Keyboard focus over a flat list, skipping disabled options. */
export function useListKeys(options: Option[], choose: (o: Option, e: React.SyntheticEvent) => void) {
  const [active, setActive] = React.useState(-1);
  const step = (dir: 1 | -1) => setActive(i => {
    for (let n = 1; n <= options.length; n++) {
      const next = (((i < 0 && dir < 0 ? 0 : i) + dir * n) % options.length + options.length) % options.length;
      if (!options[next].disabled) return next;
    }
    return i;
  });
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1); }
    else if (e.key === 'Enter' && options[active]) { e.preventDefault(); if (!options[active].disabled) choose(options[active], e); }
  };
  return { active, setActive, onKeyDown };
}

interface ListProps {
  /** Element id. */
  id: string;
  /** Items to list. */ options: Option[];
  /** Highlighted position. */ active: number;
  /** Chosen values. */ selected: (o: Option) => boolean;
  /** Picks an item. */
  choose: (o: Option, e: React.SyntheticEvent) => void;
  /** Moves the highlight. */ setActive: (i: number) => void;
  /** Several items can be chosen. */
  multiple?: boolean;
  /** Search text, for highlighting. */ keyword?: string;
  /** Shown when there are no items. */ empty: string;
  /** The picker's props. */
  props: Pick<ListPickerProps, 'renderMenuItem' | 'renderMenuGroup' | 'renderMenu' | 'renderOption' | 'renderOptionGroup' | 'renderListbox' | 'listboxMaxHeight' | 'menuClassName' | 'menuStyle' | 'menuMaxHeight' | 'onGroupTitleClick' | 'groupBy'>;
}
export function OptionList({ id, options, active, selected, choose, setActive, multiple, keyword, empty, props }: ListProps) {
  const { renderOption, renderMenuItem = renderOption, renderOptionGroup, renderMenuGroup = renderOptionGroup, renderListbox, renderMenu = renderListbox, listboxMaxHeight = 280,
    menuClassName, menuStyle, menuMaxHeight = listboxMaxHeight, onGroupTitleClick, groupBy } = props;
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { ref.current?.querySelector('.pg-focus')?.scrollIntoView?.({ block: 'nearest' }); }, [active]);
  const menu = (
    <div ref={ref} id={id} role="listbox" aria-multiselectable={multiple || undefined} className={cx('pg-options', menuClassName)} style={{ maxHeight: menuMaxHeight, ...menuStyle }}>
      {options.map((o, i) => {
        const on = selected(o);
        const label = keyword && typeof o.label === 'string' ? highlight(o.label, keyword) : o.label;
        return (
          <React.Fragment key={String(o.value)}>
            {groupBy && o.group !== options[i - 1]?.group && <div className="pg-option-group" onClick={onGroupTitleClick}>{renderMenuGroup ? renderMenuGroup(o.group, o.item) : o.group}</div>}
            <div id={`${id}-${i}`} role="option" aria-selected={on} aria-disabled={o.disabled || undefined}
              className={cx('pg-option', { 'pg-focus': i === active, 'pg-disabled': o.disabled })}
              onMouseEnter={() => setActive(i)} onMouseDown={e => e.preventDefault()} onClick={e => !o.disabled && choose(o, e)}>
              {multiple && <span className={cx('pg-tick', { 'pg-checked': on })}>{on && <CheckIcon />}</span>}
              <span className="pg-menu-label">{renderMenuItem ? renderMenuItem(label, o.item) : label}</span>
              {!multiple && on && <CheckIcon />}
            </div>
          </React.Fragment>
        );
      })}
      {!options.length && <div className="pg-options-empty">{empty}</div>}
    </div>
  );
  return <>{renderMenu ? renderMenu(menu) : menu}</>;
}

/* SelectPicker */
export interface SelectPickerProps extends ListPickerProps {
  /** Current value. */
  value?: any;
  /** Initial value when uncontrolled. */ defaultValue?: any;
  /** Custom content of the closed field. */
  renderValue?: (value: any, item: any, selected: React.ReactNode) => React.ReactNode;
  /** Called with the new value. */
  onChange?: (value: any, event: React.SyntheticEvent) => void;
}
export const SelectPicker = React.forwardRef<PickerHandle, SelectPickerProps>(function SelectPicker(props, ref) {
  const { data = [], value, defaultValue = null, searchable = true, groupBy, sort, searchBy, renderValue, onChange, onSelect, onSearch, onClose, locale: override } = props;
  const { locale } = useCustom();
  const words = { ...locale, ...override };
  const [current, setCurrent] = useControlled<any>(value, defaultValue);
  const [keyword, setKeyword] = React.useState('');
  const options = toOptions(data, props, groupBy);
  const visible = arrange(filterOptions(options, keyword, searchBy), groupBy, sort);
  const selected = options.find(o => o.value === current);
  const closeRef = React.useRef<() => void>(() => {});
  const choose = (o: Option, e: React.SyntheticEvent) => {
    setCurrent(o.value); onSelect?.(o.value, o.item, e);
    if (o.value !== current) onChange?.(o.value, e);
    setKeyword(''); closeRef.current();
  };
  const keys = useListKeys(visible, choose);
  const hasValue = current !== null && current !== undefined && current !== '' && (!!selected || !!renderValue);
  const { onChange: _c, onSelect: _s, ...shell } = props;
  return (
    <PickerShell {...shell} ref={ref} hasValue={hasValue} display={hasValue && (renderValue ? renderValue(current, selected?.item, selected?.label) : selected?.label)}
      onClose={() => { setKeyword(''); keys.setActive(-1); onClose?.(); }}
      onClear={e => { setCurrent(null); onChange?.(null, e); }}
      onToggleKey={searchable ? undefined : keys.onKeyDown}
      popup={({ close, id }) => {
        closeRef.current = close;
        return (
          <>
            {searchable && <SearchBox value={keyword} placeholder={words.search} listId={`${id}-list`} activeId={keys.active >= 0 ? `${id}-list-${keys.active}` : undefined}
              onChange={(v, e) => { setKeyword(v); keys.setActive(0); onSearch?.(v, e); }} onKeyDown={keys.onKeyDown} />}
            <OptionList id={`${id}-list`} options={visible} active={keys.active} setActive={keys.setActive} selected={o => o.value === current} choose={choose} keyword={keyword} empty={words.noResults} props={props} />
          </>
        );
      }} />
  );
});

/* CheckPicker and TagPicker */
export interface CheckPickerProps extends ListPickerProps {
  /** Current value. */
  value?: any[];
  /** Initial value when uncontrolled. */ defaultValue?: any[];
  /** Keep checked options at the top. */
  sticky?: boolean;
  /** Show how many are selected. */
  countable?: boolean;
  /** Custom content of the closed field. */
  renderValue?: (value: any[], items: any[], selected: React.ReactNode) => React.ReactNode;
  /** Called with the new value. */
  onChange?: (value: any[], event: React.SyntheticEvent) => void;
}
interface MultiProps extends CheckPickerProps {
  /** Shows the chosen items as tags. */
  tags?: boolean;
  /** Custom content beside each checkbox. */
  renderCheckbox?: boolean;
  /** New items can be typed in. */
  creatable?: boolean;
  /** Called when a new item is created. */
  onCreate?: (value: any, item: any, event: React.SyntheticEvent) => void;
}
const MultiPicker = React.forwardRef<PickerHandle, MultiProps>(function MultiPicker(props, ref) {
  const { data = [], value, defaultValue = [], searchable = true, groupBy, sort, searchBy, sticky, countable = !props.tags, renderValue, tags, renderCheckbox = true, creatable, onCreate, onChange, onSelect, onSearch, onClose, locale: override, disabled, readOnly, labelKey = 'label', valueKey = 'value' } = props;
  const { locale } = useCustom();
  const words = { ...locale, ...override };
  const [current, setCurrent] = useControlled<any[]>(value === null ? [] : value, defaultValue);
  const [keyword, setKeyword] = React.useState('');
  const [created, setCreated] = React.useState<any[]>([]);
  const [pinned, setPinned] = React.useState<any[]>([]);
  const options = toOptions([...data, ...created], props, groupBy);
  let visible = arrange(filterOptions(options, keyword, searchBy), groupBy, sort);
  if (sticky) visible = [...visible.filter(o => pinned.includes(o.value)), ...visible.filter(o => !pinned.includes(o.value))];
  const fresh = creatable && keyword && !options.some(o => textOf(o.label).toLowerCase() === keyword.toLowerCase());
  if (fresh) visible = [{ label: keyword, value: keyword, disabled: false, item: { [labelKey]: keyword, [valueKey]: keyword } }, ...visible];
  const chosen = current.map(v => options.find(o => o.value === v) ?? { label: String(v), value: v, disabled: false, item: { [labelKey]: v, [valueKey]: v } });
  const update = (next: any[], e: React.SyntheticEvent) => { setCurrent(next); onChange?.(next, e); };
  const choose = (o: Option, e: React.SyntheticEvent) => {
    if (fresh && o.value === keyword) { setCreated(c => [...c, o.item]); onCreate?.(o.value, o.item, e); setKeyword(''); }
    onSelect?.(o.value, o.item, e);
    update(current.includes(o.value) ? current.filter(v => v !== o.value) : [...current, o.value], e);
  };
  const keys = useListKeys(visible, choose);
  const locked = disabled || readOnly;
  const summary = tags
    ? <span className="pg-picker-tags">{chosen.map(o => (
        <span key={String(o.value)} className="pg-tag pg-size-sm"><span>{o.label}</span>
          {!locked && !o.disabled && <button type="button" className="pg-close" aria-label={`${words.remove} ${textOf(o.label)}`}
            onClick={e => { e.stopPropagation(); update(current.filter(v => v !== o.value), e); }}><CloseIcon /></button>}
        </span>))}</span>
    : <>{chosen.map((o, i) => <React.Fragment key={String(o.value)}>{i > 0 && ', '}{o.label}</React.Fragment>)}{countable && <span className="pg-picker-count">{current.length}</span>}</>;
  const { onChange: _c, onSelect: _s, tags: _t, ...shell } = props;
  return (
    <PickerShell {...shell} ref={ref} hasValue={!!current.length} display={renderValue && current.length ? renderValue(current, chosen.map(o => o.item), summary) : summary}
      onOpen={() => { setPinned(current); props.onOpen?.(); }}
      onClose={() => { setKeyword(''); keys.setActive(-1); onClose?.(); }}
      onClear={e => update([], e)}
      onToggleKey={searchable ? undefined : keys.onKeyDown}
      popup={({ id }) => (
        <>
          {searchable && <SearchBox value={keyword} placeholder={words.search} listId={`${id}-list`} activeId={keys.active >= 0 ? `${id}-list-${keys.active}` : undefined}
            onChange={(v, e) => { setKeyword(v); keys.setActive(0); onSearch?.(v, e); }}
            onKeyDown={e => {
              if (e.key === 'Backspace' && !keyword && tags && current.length) update(current.slice(0, -1), e);
              else keys.onKeyDown(e);
            }} />}
          <OptionList id={`${id}-list`} multiple={renderCheckbox} options={visible} active={keys.active} setActive={keys.setActive} selected={o => current.includes(o.value)} choose={choose} keyword={keyword} empty={words.noResults} props={props} />
        </>
      )} />
  );
});

export const CheckPicker = React.forwardRef<PickerHandle, CheckPickerProps>((p, ref) => <MultiPicker {...p} ref={ref} />);
export interface TagPickerProps extends CheckPickerProps {
  /** Custom content beside each checkbox. */
  renderMenuItemCheckbox?: boolean;
  /** Custom content beside each checkbox. */ renderCheckbox?: boolean;
  /** New items can be typed in. */
  creatable?: boolean;
  /** Called when a new item is created. */
  onCreate?: (value: any, item: any, event: React.SyntheticEvent) => void;
}
export const TagPicker = React.forwardRef<PickerHandle, TagPickerProps>(({ renderMenuItemCheckbox = true, renderCheckbox = renderMenuItemCheckbox, ...p }, ref) =>
  <MultiPicker {...p} ref={ref} tags renderCheckbox={renderCheckbox} />);

export interface InputPickerProps extends SelectPickerProps {
  /** New items can be typed in. */
  creatable?: boolean;
  /** Called when a new item is created. */
  onCreate?: (value: any, item: any, event: React.SyntheticEvent) => void;
}
/** SelectPicker that can add the typed text as a new option. */
export const InputPicker = React.forwardRef<PickerHandle, InputPickerProps>(function InputPicker({ creatable, onCreate, data = [], labelKey = 'label', valueKey = 'value', onSearch, onSelect, ...rest }, ref) {
  const [keyword, setKeyword] = React.useState('');
  const [created, setCreated] = React.useState<any[]>([]);
  const all = [...data, ...created];
  const fresh = creatable && keyword && !toOptions(all, { labelKey, valueKey }).some(o => textOf(o.label).toLowerCase() === keyword.toLowerCase());
  return <SelectPicker {...rest} ref={ref} labelKey={labelKey} valueKey={valueKey} data={fresh ? [{ [labelKey]: keyword, [valueKey]: keyword }, ...all] : all}
    onSearch={(v, e) => { setKeyword(v); onSearch?.(v, e); }}
    onSelect={(v, item, e) => { if (fresh && v === keyword) { setCreated(c => [...c, item]); onCreate?.(v, item, e); } setKeyword(''); onSelect?.(v, item, e); }} />;
});

/* TagInput */
export interface TagInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'onSelect'> {
  /** Current value. */
  value?: string[];
  /** Initial value when uncontrolled. */ defaultValue?: string[];
  /** Key that turns the typed text into a tag. */
  trigger?: 'Enter' | 'Comma' | 'Space' | Array<'Enter' | 'Comma' | 'Space'>;
  /** Control size. */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Stretches to the parent width. */
  block?: boolean;
  /** Shows the value as plain text. */ plaintext?: boolean;
  /** Called with the new value. */
  onChange?: (value: string[], event: React.SyntheticEvent) => void;
  /** Called when a new item is created. */
  onCreate?: (value: string, event: React.SyntheticEvent) => void;
}
const triggerKeys = { Enter: 'Enter', Comma: ',', Space: ' ' };
export const TagInput = React.forwardRef<HTMLInputElement, TagInputProps>(function TagInput(
  { value, defaultValue = [], trigger = 'Enter', size = 'md', block, plaintext, disabled, readOnly, className, placeholder, onChange, onCreate, onKeyDown, onBlur, ...rest }, ref,
) {
  const { locale } = useCustom();
  const [tags, setTags] = useControlled(value === null ? [] : value, defaultValue);
  const [text, setText] = React.useState('');
  const input = React.useRef<HTMLInputElement>(null);
  const update = (next: string[], e: React.SyntheticEvent) => { setTags(next); onChange?.(next, e); };
  const add = (e: React.SyntheticEvent) => {
    const tag = text.trim();
    setText('');
    if (tag && !tags.includes(tag)) { update([...tags, tag], e); onCreate?.(tag, e); }
  };
  if (plaintext) return <span className="pg-plaintext">{tags.join(', ') || '-'}</span>;
  return (
    <div className={cx('pg-picker pg-tag-input', `pg-size-${size}`, { 'pg-block': block, 'pg-disabled': disabled }, className)} onClick={() => input.current?.focus()}>
      <span className="pg-picker-tags">
        {tags.map(t => <span key={t} className="pg-tag pg-size-sm"><span>{t}</span>{!disabled && !readOnly && <button type="button" className="pg-close" aria-label={`${locale.remove} ${t}`} onClick={e => update(tags.filter(x => x !== t), e)}><CloseIcon /></button>}</span>)}
        <input {...rest} ref={mergeRefs(input, ref)} value={text} disabled={disabled} readOnly={readOnly} placeholder={tags.length ? undefined : placeholder}
          onChange={e => setText(e.target.value)}
          onBlur={e => { add(e); onBlur?.(e); }}
          onKeyDown={e => {
            onKeyDown?.(e);
            if (([] as Array<keyof typeof triggerKeys>).concat(trigger).some(t => triggerKeys[t] === e.key) && !e.nativeEvent.isComposing) { e.preventDefault(); add(e); }
            else if (e.key === 'Backspace' && !text && tags.length && !readOnly) update(tags.slice(0, -1), e);
          }} />
      </span>
    </div>
  );
});

/* AutoComplete */
export interface AutoCompleteProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'onSelect'> {
  /** The items. */
  data: ReadonlyArray<string | Item>;
  /** Current value. */
  value?: string;
  /** Initial value when uncontrolled. */ defaultValue?: string;
  /** Side the popup opens on. */
  placement?: PickerBaseProps['placement'];
  /** Enter picks the highlighted suggestion. */
  selectOnEnter?: boolean;
  /** Whether the popup is open. */
  open?: boolean;
  /** Control size. */ size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Says which items match the text. */
  filterBy?: (value: string, item: any) => boolean;
  /** Custom content of an item. */
  renderMenuItem?: (label: React.ReactNode, item: any) => React.ReactNode;
  /** Shows the value as plain text. */
  plaintext?: boolean;
  /** Ref to the native input. */
  inputRef?: React.Ref<HTMLInputElement>;
  /** Called with the new value. */
  onChange?: (value: string, event: React.SyntheticEvent) => void;
  /** Called when an item is picked. */
  onSelect?: (value: any, item: any, event: React.SyntheticEvent) => void;
  /** Called when the popup opens. */
  onOpen?: () => void;
  /** Called when the popup closes. */ onClose?: () => void;
  /** Called when the highlight moves. */
  onMenuFocus?: (value: any, event: React.KeyboardEvent) => void;
}
export const AutoComplete = React.forwardRef<HTMLDivElement, AutoCompleteProps>(function AutoComplete(
  { data = [], value, defaultValue = '', placement = 'bottomStart', selectOnEnter = true, open, size = 'md', filterBy, renderMenuItem, plaintext, disabled, readOnly, inputRef, className, style, id, onChange, onSelect, onOpen, onClose, onMenuFocus, onFocus, onBlur, onKeyDown, ...rest }, ref,
) {
  const [text, setText] = useControlled(value, defaultValue);
  const [focused, setFocused] = React.useState(false);
  const anchor = React.useRef<HTMLDivElement>(null);
  const auto = React.useId();
  const all = toOptions(data, {});
  const options = filterOptions(all, text ?? '', filterBy ? (k, _l, item) => filterBy(k, item) : undefined);
  const shown = !disabled && !readOnly && (open ?? (focused && !!text && options.length > 0));
  const show = (next: boolean) => { if (next !== focused) { setFocused(next); (next ? onOpen : onClose)?.(); } };
  const choose = (o: Option, e: React.SyntheticEvent) => { const v = String(o.value); setText(v); onChange?.(v, e); onSelect?.(o.value, o.item, e); show(false); };
  const keys = useListKeys(options, choose);
  if (plaintext) return <span className="pg-plaintext">{text || '-'}</span>;
  return (
    <>
    <div ref={mergeRefs(anchor, ref)} className={cx('pg-autocomplete', className)} style={style}>
      <input {...rest} id={id} ref={inputRef} role="combobox" aria-expanded={shown} aria-autocomplete="list" aria-controls={shown ? auto : undefined}
        aria-activedescendant={keys.active >= 0 && shown ? `${auto}-${keys.active}` : undefined} autoComplete={rest.autoComplete ?? 'off'}
        className={cx('pg-input', `pg-size-${size}`)} value={text ?? ''} disabled={disabled} readOnly={readOnly}
        onChange={e => { setText(e.target.value); onChange?.(e.target.value, e); keys.setActive(0); show(true); }}
        onFocus={e => { show(true); onFocus?.(e); }}
        onBlur={e => { show(false); onBlur?.(e); }}
        onKeyDown={e => {
          onKeyDown?.(e);
          if (e.key === 'Escape') return show(false);
          if (!shown || (e.key === 'Enter' && !selectOnEnter)) return;
          keys.onKeyDown(e);
          if (e.key.startsWith('Arrow')) onMenuFocus?.(options[keys.active]?.value, e);
        }} />
    </div>
      <Popup anchor={anchor} open={shown} placement={placement} matchWidth className="pg-picker-popup pg-glass">
        <OptionList id={auto} options={options} active={keys.active} setActive={keys.setActive} selected={() => false} choose={choose} empty="" props={{ renderMenuItem }} />
      </Popup>
    </>
  );
});
