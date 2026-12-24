import * as React from 'react';
import { cx, textOf, useControlled } from '../internal/utils';
import { CheckIcon, ChevronRight } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { DataProps } from '../Picker';
import { PickerBaseProps, PickerHandle, PickerShell, SearchBox } from '../Picker/shell';
import { buildTree, checkState, flatten, toggleChecked, TreeNode } from '../Tree';

export interface CascadeBaseProps extends DataProps {
  /** Width of each column. */
  columnWidth?: number;
  /** Height of each column. */ columnHeight?: number;
  /** Shows a search box. */
  searchable?: boolean;
  /** Load children the first time a node with an empty `children` array opens. */
  getChildren?: (node: any) => Promise<any[]>;
  /** Wraps or replaces a column. */
  renderColumn?: (childNodes: React.ReactNode, column: {
  /** Items in the column. */ items: any[];
  /** Item the column belongs to. */ parentItem?: any;
  /** Column number, from 0. */ layer: number }) => React.ReactNode;
  /** Custom content of an item. */
  renderTreeNode?: (label: React.ReactNode, item: any) => React.ReactNode;
  /** Custom content of a search result. */
  renderSearchItem?: (node: React.ReactNode, items: any[]) => React.ReactNode;
  /** Called when an item is picked. */
  onSelect?: (node: any, selectedPaths: any[], event: React.SyntheticEvent) => void;
  /** Called with the search text. */
  onSearch?: (keyword: string, event?: React.SyntheticEvent) => void;
}

export const pathOf = (node: TreeNode) => { const path: TreeNode[] = []; for (let n: TreeNode | null = node; n; n = n.parent) path.unshift(n); return path; };
const trail = (node: TreeNode) => pathOf(node).map((n, i) => <React.Fragment key={String(n.value)}>{i > 0 && ' / '}{n.label}</React.Fragment>);

interface ColumnsProps extends CascadeBaseProps {
  /** Several items can be chosen. */
  multiple?: boolean;
  /** Ticking a parent ticks its children. */ cascade?: boolean;
  /** Items shown without a checkbox. */ uncheckableItemValues?: any[];
  /** Highlighted item. */
  selected?: any;
  /** Ticked items. */ checked?: any[];
  /** Called when an item is chosen. */
  onPick: (node: TreeNode, tree: TreeNode[], event: React.SyntheticEvent) => void;
}
function Columns({ data = [], columnWidth = 160, columnHeight = 220, searchable, getChildren, renderColumn, renderTreeNode, renderSearchItem, onSelect, onSearch, multiple, cascade = true, uncheckableItemValues = [], selected, checked = [], onPick, ...keys }: ColumnsProps) {
  const { locale } = useCustom();
  const [extra, setExtra] = React.useState(() => new Map<any, any[]>());
  const [loading, setLoading] = React.useState<any>(undefined);
  const [keyword, setKeyword] = React.useState('');
  const tree = buildTree(data, keys, extra);
  const all = flatten(tree);
  const [open, setOpen] = React.useState<any>(() => {
    const start = all.find(n => n.value === (multiple ? checked[0] : selected));
    return start ? (start.children ? start.value : start.parent?.value) : undefined;
  });
  const openNode = all.find(n => n.value === open);
  const columns: Array<{
  /** Item above the column. */ parent?: TreeNode;
  /** Items in the column. */ nodes: TreeNode[] }> = [{ nodes: tree }];
  if (openNode) pathOf(openNode).forEach(p => p.children && columns.push({ parent: p, nodes: p.children }));
  const set = new Set(checked);
  const cascades = (n: TreeNode) => cascade && !uncheckableItemValues.includes(n.value);

  const expand = async (n: TreeNode) => {
    setOpen(n.value);
    if (getChildren && n.children && !n.children.length && !extra.has(n.value)) {
      setLoading(n.value);
      try { const kids = await getChildren(n.item); setExtra(m => new Map(m).set(n.value, kids)); }
      finally { setLoading(undefined); }
    }
  };
  const pick = (n: TreeNode, e: React.SyntheticEvent) => {
    onSelect?.(n.item, pathOf(n).map(p => p.item), e);
    onPick(n, tree, e);
  };
  const box = (n: TreeNode) => {
    if (!multiple || uncheckableItemValues.includes(n.value)) return null;
    const state = checkState(n, set, cascades);
    return <span role="checkbox" tabIndex={-1} aria-checked={state === 'mixed' ? 'mixed' : state === 'checked'} aria-label={textOf(n.label)} className={cx('pg-tick', { 'pg-checked': state === 'checked', 'pg-mixed': state === 'mixed' })}
      onClick={e => { e.stopPropagation(); if (!n.disabled) pick(n, e); }}>{state === 'checked' && <CheckIcon />}</span>;
  };
  const activate = (n: TreeNode, e: React.SyntheticEvent) => {
    if (n.disabled) return;
    if (n.children) { expand(n); if (!multiple) pick(n, e); else onSelect?.(n.item, pathOf(n).map(p => p.item), e); }
    else pick(n, e);
  };
  const key = (e: React.KeyboardEvent<HTMLElement>, n: TreeNode) => {
    const li = e.currentTarget;
    const column = li.closest('ul')!;
    if (e.key === 'ArrowDown') (li.nextElementSibling as HTMLElement | null)?.focus();
    else if (e.key === 'ArrowUp') (li.previousElementSibling as HTMLElement | null)?.focus();
    else if (e.key === 'ArrowRight' && n.children) { expand(n); setTimeout(() => (column.nextElementSibling?.firstElementChild as HTMLElement | null)?.focus()); }
    else if (e.key === 'ArrowLeft') { column.previousElementSibling?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus(); setOpen(n.parent?.parent?.value); }
    else if (e.key === 'Enter' || e.key === ' ') activate(n, e);
    else return;
    e.preventDefault();
  };
  const results = keyword ? all.filter(n => (multiple || !n.children) && textOf(n.label).toLowerCase().includes(keyword.toLowerCase())) : [];
  return (
    <>
      {searchable && <SearchBox value={keyword} placeholder={locale.search} onChange={(v, e) => { setKeyword(v); onSearch?.(v, e); }} />}
      {keyword ? (
        <div className="pg-options" role="listbox">
          {results.map(n => {
            const row = <div key={String(n.value)} role="option" aria-selected={!multiple && n.value === selected} className={cx('pg-option', { 'pg-disabled': n.disabled })} onClick={e => !n.disabled && pick(n, e)}>{box(n)}<span>{trail(n)}</span></div>;
            return renderSearchItem ? <React.Fragment key={String(n.value)}>{renderSearchItem(row, pathOf(n).map(p => p.item))}</React.Fragment> : row;
          })}
          {!results.length && <div className="pg-options-empty">{locale.noResults}</div>}
        </div>
      ) : (
        <div className="pg-cascade">
          {columns.map((column, layer) => {
            const list = (
              <ul role="group" style={{ width: columnWidth, height: columnHeight }}>
                {column.nodes.map((n, i) => (
                  <li key={String(n.value)} role="treeitem" tabIndex={(layer === 0 && i === 0) ? 0 : -1} aria-level={layer + 1}
                    aria-expanded={n.children ? columns[layer + 1]?.parent === n : undefined} aria-selected={!multiple && n.value === selected} aria-disabled={n.disabled || undefined}
                    className={cx('pg-option', { 'pg-focus': columns[layer + 1]?.parent === n, 'pg-disabled': n.disabled })} onClick={e => activate(n, e)} onKeyDown={e => key(e, n)}>
                    {box(n)}
                    <span className="pg-menu-label">{renderTreeNode ? renderTreeNode(n.label, n.item) : n.label}</span>
                    {n.children && (loading === n.value ? <span className="pg-spinner" /> : <ChevronRight />)}
                  </li>
                ))}
                {!column.nodes.length && loading !== column.parent?.value && <li className="pg-options-empty">{locale.emptyMessage}</li>}
              </ul>
            );
            return <React.Fragment key={layer}>{renderColumn ? renderColumn(list, { items: column.nodes.map(n => n.item), parentItem: column.parent?.item, layer }) : list}</React.Fragment>;
          })}
        </div>
      )}
    </>
  );
}

export interface CascadeTreeProps extends CascadeBaseProps {
  /** Current value. */
  value?: any;
  /** Initial value when uncontrolled. */ defaultValue?: any;
  /** Extra CSS class. */ className?: string;
  /** Called with the new value. */
  onChange?: (value: any, event: React.SyntheticEvent) => void;
}
export function CascadeTree({ value, defaultValue = null, className, onChange, ...rest }: CascadeTreeProps) {
  const [current, setCurrent] = useControlled<any>(value, defaultValue);
  return <div role="tree" className={cx('pg-cascade-panel', className)}><Columns {...rest} selected={current} onPick={(n, _t, e) => { setCurrent(n.value); onChange?.(n.value, e); }} /></div>;
}

export interface MultiCascadeTreeProps extends Omit<CascadeTreeProps, 'value' | 'defaultValue' | 'onChange'> {
  /** Current value. */
  value?: any[];
  /** Initial value when uncontrolled. */ defaultValue?: any[];
  /** Ticking a parent ticks its children. */
  cascade?: boolean;
  /** Items shown without a checkbox. */ uncheckableItemValues?: any[];
  /** Called with the new value. */
  onChange?: (value: any[], event: React.SyntheticEvent) => void;
}
export function MultiCascadeTree({ value, defaultValue = [], cascade = true, className, onChange, ...rest }: MultiCascadeTreeProps) {
  const [current, setCurrent] = useControlled<any[]>(value === null ? [] : value, defaultValue);
  return <div role="tree" aria-multiselectable="true" className={cx('pg-cascade-panel', className)}><Columns {...rest} multiple cascade={cascade} checked={current}
    onPick={(n, tree, e) => { const next = toggleChecked(tree, current, n, x => cascade && !rest.uncheckableItemValues?.includes(x.value)); setCurrent(next); onChange?.(next, e); }} /></div>;
}

export interface CascaderProps extends PickerBaseProps, CascadeBaseProps {
  /** Current value. */
  value?: any;
  /** Initial value when uncontrolled. */ defaultValue?: any;
  /** Show the columns in the page instead of a popup. */
  inline?: boolean;
  /** A parent can be the value. */
  parentSelectable?: boolean;
  /** Custom content of the closed field. */
  renderValue?: (value: any, selectedPaths: any[], selected: React.ReactNode) => React.ReactNode;
  /** Called with the new value. */
  onChange?: (value: any, event: React.SyntheticEvent) => void;
}
export const Cascader = React.forwardRef<PickerHandle, CascaderProps>(function Cascader(props, ref) {
  const { value, defaultValue = null, inline, parentSelectable, searchable = true, renderValue, onChange, onSelect } = props;
  const [current, setCurrent] = useControlled<any>(value, defaultValue);
  const node = flatten(buildTree(props.data ?? [], props)).find(n => n.value === current);
  const pickInto = (close?: () => void) => (n: TreeNode, _t: TreeNode[], e: React.SyntheticEvent) => {
    if (n.children && !parentSelectable) return;
    setCurrent(n.value); if (n.value !== current) onChange?.(n.value, e);
    if (!n.children) close?.();
  };
  const columns = (close?: () => void) => <div role="tree"><Columns {...props} searchable={searchable} selected={current} onSelect={onSelect} onPick={pickInto(close)} /></div>;
  if (inline) return <div className={cx('pg-cascade-panel', props.className)} style={props.style}>{columns()}</div>;
  const { onChange: _c, onSelect: _s, ...shell } = props;
  const summary = node && <>{trail(node)}</>;
  return <PickerShell {...shell} ref={ref} haspopup="tree" popupAutoWidth={false} hasValue={!!node} display={node && (renderValue ? renderValue(current, pathOf(node).map(n => n.item), summary) : summary)}
    onClear={e => { setCurrent(null); onChange?.(null, e); }} popup={({ close }) => columns(close)} />;
});

export interface MultiCascaderProps extends Omit<CascaderProps, 'value' | 'defaultValue' | 'onChange' | 'renderValue' | 'parentSelectable'> {
  /** Current value. */
  value?: any[];
  /** Initial value when uncontrolled. */ defaultValue?: any[];
  /** Ticking a parent ticks its children. */
  cascade?: boolean;
  /** Items shown without a checkbox. */ uncheckableItemValues?: any[];
  /** Shows how many are selected. */ countable?: boolean;
  /** Custom content of the closed field. */
  renderValue?: (value: any[], selectedItems: any[], selected: React.ReactNode) => React.ReactNode;
  /** Called with the new value. */
  onChange?: (value: any[], event: React.SyntheticEvent) => void;
}
export const MultiCascader = React.forwardRef<PickerHandle, MultiCascaderProps>(function MultiCascader(props, ref) {
  const { value, defaultValue = [], inline, searchable = true, cascade = true, countable = true, uncheckableItemValues = [], renderValue, onChange, onSelect } = props;
  const [current, setCurrent] = useControlled<any[]>(value === null ? [] : value, defaultValue);
  const all = flatten(buildTree(props.data ?? [], props));
  const chosen = current.map(v => all.find(n => n.value === v)).filter(Boolean) as TreeNode[];
  const update = (next: any[], e: React.SyntheticEvent) => { setCurrent(next); onChange?.(next, e); };
  const columns = <div role="tree" aria-multiselectable="true"><Columns {...props} searchable={searchable} multiple cascade={cascade} checked={current} onSelect={onSelect}
    onPick={(n, t, e) => update(toggleChecked(t, current, n, x => cascade && !uncheckableItemValues.includes(x.value)), e)} /></div>;
  if (inline) return <div className={cx('pg-cascade-panel', props.className)} style={props.style}>{columns}</div>;
  const summary = <>{chosen.map((n, i) => <React.Fragment key={String(n.value)}>{i > 0 && ', '}{n.label}</React.Fragment>)}{countable && <span className="pg-picker-count">{chosen.length}</span>}</>;
  const { onChange: _c, onSelect: _s, ...shell } = props;
  return <PickerShell {...shell} ref={ref} haspopup="tree" popupAutoWidth={false} hasValue={!!chosen.length} display={renderValue && chosen.length ? renderValue(current, chosen.map(n => n.item), summary) : summary}
    onClear={e => update([], e)} popup={() => columns} />;
});
