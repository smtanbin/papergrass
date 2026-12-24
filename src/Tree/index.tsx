import * as React from 'react';
import { cx, textOf, useControlled } from '../internal/utils';
import { CheckIcon, ChevronDown, ChevronRight } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { highlight } from '../Typography';
import { DataProps } from '../Picker';
import { PickerBaseProps, PickerHandle, PickerShell, SearchBox } from '../Picker/shell';

export interface TreeNode {
  /** The original item. */ item: any;
  /** Current value. */ value: any;
  /** Text of the item. */ label: React.ReactNode;
  /** Blocks input. */ disabled: boolean;
  /** Item above this one. */ parent: TreeNode | null;
  /** Items below this one. */ children: TreeNode[] | null;
  /** Level in the tree, from 0. */ depth: number }

export function buildTree(data: readonly any[], keys: Partial<DataProps>, extra: Map<any, any[]> = new Map(), parent: TreeNode | null = null, depth = 0): TreeNode[] {
  const { labelKey = 'label', valueKey = 'value', childrenKey = 'children', disabledItemValues = [] } = keys;
  return data.map(item => {
    const node: TreeNode = { item, value: item[valueKey], label: item[labelKey], disabled: disabledItemValues.includes(item[valueKey]) || !!parent?.disabled, parent, children: null, depth };
    const kids = extra.get(node.value) ?? item[childrenKey];
    if (kids) node.children = buildTree(kids, keys, extra, node, depth + 1);
    return node;
  });
}
export const flatten = (nodes: TreeNode[]): TreeNode[] => nodes.flatMap(n => [n, ...(n.children ? flatten(n.children) : [])]);

export type CheckState = 'checked' | 'mixed' | 'unchecked';
/** State of a node given the set of checked values, with parent/child cascade. */
export function checkState(node: TreeNode, checked: Set<any>, cascade: (n: TreeNode) => boolean): CheckState {
  if (checked.has(node.value)) return 'checked';
  if (!node.children?.length || !cascade(node)) {
    let p = node.parent;
    while (p && cascade(p)) { if (checked.has(p.value)) return 'checked'; p = p.parent; }
    return 'unchecked';
  }
  for (let p = node.parent; p && cascade(p); p = p.parent) if (checked.has(p.value)) return 'checked';
  const states = node.children.map(c => checkState(c, checked, cascade));
  return states.every(s => s === 'checked') ? 'checked' : states.some(s => s !== 'unchecked') ? 'mixed' : 'unchecked';
}
/** Toggle a node and return the smallest value list, collapsing full branches into their parent. */
export function toggleChecked(tree: TreeNode[], value: any[], node: TreeNode, cascade: (n: TreeNode) => boolean): any[] {
  const all = flatten(tree);
  const set = new Set(value);
  const full = new Set(all.filter(n => checkState(n, set, cascade) === 'checked').map(n => n.value));
  const on = !full.has(node.value);
  const apply = (n: TreeNode) => {
    if (n.disabled) return;
    if (on) full.add(n.value); else full.delete(n.value);
    if (cascade(n)) n.children?.forEach(apply);
  };
  apply(node);
  for (let p = node.parent; p && cascade(p); p = p.parent) {
    if (p.children!.every(c => full.has(c.value))) full.add(p.value); else full.delete(p.value);
  }
  return all.filter(n => full.has(n.value) && !(n.parent && cascade(n.parent) && full.has(n.parent.value))).map(n => n.value);
}

export interface TreeBaseProps extends DataProps {
  /** Open branches. */
  expandItemValues?: any[];
  /** Branches open at first. */ defaultExpandItemValues?: any[];
  /** Opens every branch at first. */ defaultExpandAll?: boolean;
  /** Text to filter by. */
  searchKeyword?: string;
  /** Says which items match. */ searchBy?: (keyword: string, label: React.ReactNode, item: any) => boolean;
  /** Draws guide lines. */
  showIndentLine?: boolean;
  /** Shows shadows when it scrolls. */ scrollShadow?: boolean;
  /** Height of the scroll area. */
  height?: number;
  /** Custom content of an item. */
  renderTreeNode?: (node: any) => React.ReactNode;
  /** Custom open/close icon. */
  renderTreeIcon?: (node: any, expanded: boolean) => React.ReactNode;
  /** Load children the first time a node with an empty `children` array opens. */
  getChildren?: (node: any) => Promise<any[]>;
  /** Called when a branch opens or closes. */
  onExpand?: (expandItemValues: any[], node: any, concat?: unknown) => void;
  /** Called when an item is picked. */
  onSelect?: (node: any, value: any, event: React.SyntheticEvent) => void;
}

interface ViewProps extends TreeBaseProps {
  /** Several items can be chosen. */
  multiple?: boolean;
  /** Highlighted item. */
  selected?: any;
  /** Ticked items. */
  checked?: any[];
  /** Ticking a parent ticks its children. */
  cascade?: boolean;
  /** Items shown without a checkbox. */
  uncheckableItemValues?: any[];
  /** Called when an item is chosen. */
  onPick: (node: TreeNode, tree: TreeNode[], event: React.SyntheticEvent) => void;
  /** Extra CSS class. */
  className?: string;
  /** Inline styles. */ style?: React.CSSProperties;
  /** Element id. */ id?: string;
  /** Text of the item. */ label?: string;
}
export function TreeView({ data = [], expandItemValues, defaultExpandItemValues, defaultExpandAll, searchKeyword = '', searchBy, showIndentLine, scrollShadow, height, renderTreeNode, renderTreeIcon, getChildren, onExpand, onSelect, multiple, selected, checked = [], cascade = true, uncheckableItemValues = [], onPick, className, style, id, label, ...keys }: ViewProps) {
  const { locale } = useCustom();
  const [extra, setExtra] = React.useState(() => new Map<any, any[]>());
  const [loading, setLoading] = React.useState<any[]>([]);
  const tree = buildTree(data, keys, extra);
  const [expanded, setExpanded] = useControlled<any[]>(expandItemValues, defaultExpandItemValues ?? (defaultExpandAll ? flatten(tree).filter(n => n.children).map(n => n.value) : []));
  const [focus, setFocus] = React.useState<any>(undefined);
  const root = React.useRef<HTMLDivElement>(null);

  const matches = (n: TreeNode) => (searchBy ? searchBy(searchKeyword, n.label, n.item) : textOf(n.label).toLowerCase().includes(searchKeyword.toLowerCase()));
  const keep = (n: TreeNode): boolean => matches(n) || !!n.children?.some(keep);
  const visible: TreeNode[] = [];
  const walk = (nodes: TreeNode[], inMatch: boolean) => nodes.forEach(n => {
    if (searchKeyword && !inMatch && !keep(n)) return;
    visible.push(n);
    if (n.children && (searchKeyword || expanded.includes(n.value))) walk(n.children, inMatch || (!!searchKeyword && matches(n)));
  });
  walk(tree, false);

  const toggle = async (n: TreeNode) => {
    const open = expanded.includes(n.value);
    const next = open ? expanded.filter(v => v !== n.value) : [...expanded, n.value];
    setExpanded(next); onExpand?.(next, n.item);
    if (!open && getChildren && n.children && !n.children.length && !extra.has(n.value)) {
      setLoading(l => [...l, n.value]);
      try { const kids = await getChildren(n.item); setExtra(m => new Map(m).set(n.value, kids)); }
      finally { setLoading(l => l.filter(v => v !== n.value)); }
    }
  };
  const pick = (n: TreeNode, e: React.SyntheticEvent) => {
    if (n.disabled || (multiple && uncheckableItemValues.includes(n.value))) return;
    onPick(n, tree, e); onSelect?.(n.item, n.value, e);
  };
  const set = new Set(checked);
  const cascades = (_n: TreeNode) => cascade && !uncheckableItemValues.includes(_n.value);
  const current = visible.some(n => n.value === focus) ? focus : visible.some(n => n.value === selected) ? selected : visible[0]?.value;
  const move = (value: any) => {
    setFocus(value);
    const i = visible.findIndex(n => n.value === value);
    root.current?.querySelectorAll<HTMLElement>('[role="treeitem"]')[i]?.focus();
  };
  const key = (e: React.KeyboardEvent, n: TreeNode) => {
    const i = visible.indexOf(n);
    const open = expanded.includes(n.value);
    if (e.key === 'ArrowDown') visible[i + 1] && move(visible[i + 1].value);
    else if (e.key === 'ArrowUp') visible[i - 1] && move(visible[i - 1].value);
    else if (e.key === 'ArrowRight') n.children && (open ? visible[i + 1] && move(visible[i + 1].value) : toggle(n));
    else if (e.key === 'ArrowLeft') n.children && open ? toggle(n) : n.parent && move(n.parent.value);
    else if (e.key === 'Enter' || e.key === ' ') pick(n, e);
    else return;
    e.preventDefault();
  };

  return (
    <div ref={root} id={id} role="tree" aria-label={label} aria-multiselectable={multiple || undefined}
      className={cx('pg-tree', { 'pg-tree-lines': showIndentLine, 'pg-scroll-shadow': scrollShadow }, className)} style={{ maxHeight: height, ...style }}>
      {visible.map(n => {
        const open = !!searchKeyword || expanded.includes(n.value);
        const state = multiple ? checkState(n, set, cascades) : undefined;
        const checkable = multiple && !uncheckableItemValues.includes(n.value);
        const content = renderTreeNode ? renderTreeNode(n.item) : searchKeyword && typeof n.label === 'string' ? highlight(n.label, searchKeyword) : n.label;
        return (
          <div key={String(n.value)} role="treeitem" aria-level={n.depth + 1} aria-expanded={n.children ? open : undefined}
            aria-selected={multiple ? undefined : n.value === selected} aria-checked={checkable ? (state === 'mixed' ? 'mixed' : state === 'checked') : undefined}
            aria-disabled={n.disabled || undefined} tabIndex={n.value === current ? 0 : -1} onKeyDown={e => key(e, n)}
            className={cx('pg-tree-node', { 'pg-active': !multiple && n.value === selected, 'pg-disabled': n.disabled })} style={{ '--pg-depth': n.depth } as React.CSSProperties}>
            {n.children
              ? <span className="pg-tree-toggle" onClick={() => toggle(n)}>{loading.includes(n.value) ? <span className="pg-spinner" /> : renderTreeIcon ? renderTreeIcon(n.item, open) : open ? <ChevronDown /> : <ChevronRight />}</span>
              : <span className="pg-tree-toggle" />}
            <span className="pg-tree-label" onClick={e => { setFocus(n.value); pick(n, e); }}>
              {checkable && <span className={cx('pg-tick', { 'pg-checked': state === 'checked', 'pg-mixed': state === 'mixed' })}>{state === 'checked' && <CheckIcon />}</span>}
              {content}
            </span>
          </div>
        );
      })}
      {!visible.length && <div className="pg-options-empty">{searchKeyword ? locale.noResults : locale.emptyMessage}</div>}
    </div>
  );
}

export interface TreeProps extends TreeBaseProps {
  /** Current value. */
  value?: any;
  /** Initial value when uncontrolled. */ defaultValue?: any;
  /** Extra CSS class. */
  className?: string;
  /** Inline styles. */ style?: React.CSSProperties;
  /** Element id. */ id?: string;
  /** Screen reader name. */ 'aria-label'?: string;
  /** Called with the new value. */
  onChange?: (value: any, event: React.SyntheticEvent) => void;
}
export function Tree({ value, defaultValue = null, onChange, 'aria-label': label, ...rest }: TreeProps) {
  const [current, setCurrent] = useControlled<any>(value, defaultValue);
  return <TreeView {...rest} label={label} selected={current} onPick={(n, _t, e) => { setCurrent(n.value); onChange?.(n.value, e); }} />;
}

export interface CheckTreeProps extends Omit<TreeProps, 'value' | 'defaultValue' | 'onChange'> {
  /** Current value. */
  value?: any[];
  /** Initial value when uncontrolled. */ defaultValue?: any[];
  /** Ticking a parent ticks its children. */
  cascade?: boolean;
  /** Items shown without a checkbox. */ uncheckableItemValues?: any[];
  /** Called with the new value. */
  onChange?: (value: any[], event: React.SyntheticEvent) => void;
}
export function CheckTree({ value, defaultValue = [], cascade = true, onChange, 'aria-label': label, ...rest }: CheckTreeProps) {
  const [current, setCurrent] = useControlled<any[]>(value === null ? [] : value, defaultValue);
  return <TreeView {...rest} label={label} multiple cascade={cascade} checked={current}
    onPick={(n, tree, e) => { const next = toggleChecked(tree, current, n, x => cascade && !rest.uncheckableItemValues?.includes(x.value)); setCurrent(next); onChange?.(next, e); }} />;
}

export interface TreePickerProps extends PickerBaseProps, TreeBaseProps {
  /** Current value. */
  value?: any;
  /** Initial value when uncontrolled. */ defaultValue?: any;
  /** Shows a search box. */
  searchable?: boolean;
  /** Only items without children can be picked. */ onlyLeafSelectable?: boolean;
  /** Height of the tree in the popup. */ treeHeight?: number;
  /** Custom content of the closed field. */
  renderValue?: (value: any, node: any, selected: React.ReactNode) => React.ReactNode;
  /** Called with the new value. */
  onChange?: (value: any, event: React.SyntheticEvent) => void;
  /** Called with the search text. */
  onSearch?: (keyword: string, event?: React.SyntheticEvent) => void;
}
export const TreePicker = React.forwardRef<PickerHandle, TreePickerProps>(function TreePicker(props, ref) {
  const { value, defaultValue = null, searchable = true, onlyLeafSelectable, treeHeight = 280, renderValue, onChange, onSearch, onSelect, searchKeyword, expandItemValues, defaultExpandItemValues, defaultExpandAll, onExpand, onClose, locale: override } = props;
  const { locale } = useCustom();
  const words = { ...locale, ...override };
  const [current, setCurrent] = useControlled<any>(value, defaultValue);
  const [keyword, setKeyword] = React.useState('');
  const tree = buildTree(props.data ?? [], props);
  const [expanded, setExpanded] = useControlled<any[]>(expandItemValues, defaultExpandItemValues ?? (defaultExpandAll ? flatten(tree).filter(n => n.children).map(n => n.value) : []));
  const selected = flatten(tree).find(n => n.value === current);
  const { onChange: _c, onSelect: _s, ...shell } = props;
  return (
    <PickerShell {...shell} ref={ref} haspopup="tree" hasValue={!!selected} display={selected && (renderValue ? renderValue(current, selected.item, selected.label) : selected.label)}
      onClose={() => { setKeyword(''); onClose?.(); }}
      onClear={e => { setCurrent(null); onChange?.(null, e); }}
      popup={({ close }) => (
        <>
          {searchable && <SearchBox value={keyword} placeholder={words.search} onChange={(v, e) => { setKeyword(v); onSearch?.(v, e); }} />}
          <TreeView {...props} label={undefined} className={undefined} style={undefined} id={undefined} height={treeHeight} searchKeyword={searchKeyword ?? keyword} selected={current}
            expandItemValues={expanded} onExpand={(v, n) => { setExpanded(v); onExpand?.(v, n); }} onSelect={onSelect}
            onPick={(n, _t, e) => { if (onlyLeafSelectable && n.children) return; setCurrent(n.value); if (n.value !== current) onChange?.(n.value, e); close(); }} />
        </>
      )} />
  );
});

export interface CheckTreePickerProps extends Omit<TreePickerProps, 'value' | 'defaultValue' | 'onChange' | 'renderValue' | 'onlyLeafSelectable'> {
  /** Current value. */
  value?: any[];
  /** Initial value when uncontrolled. */ defaultValue?: any[];
  /** Ticking a parent ticks its children. */
  cascade?: boolean;
  /** Items shown without a checkbox. */ uncheckableItemValues?: any[];
  /** Shows how many are selected. */ countable?: boolean;
  /** Custom content of the closed field. */
  renderValue?: (value: any[], nodes: any[], selected: React.ReactNode) => React.ReactNode;
  /** Called with the new value. */
  onChange?: (value: any[], event: React.SyntheticEvent) => void;
  /** Called with the items the change ticked. */
  onCascadeChange?: (value: any[], uncheckableItemValues: any[]) => void;
}
export const CheckTreePicker = React.forwardRef<PickerHandle, CheckTreePickerProps>(function CheckTreePicker(props, ref) {
  const { value, defaultValue = [], searchable = true, treeHeight = 280, cascade = true, countable = true, uncheckableItemValues = [], renderValue, onChange, onCascadeChange, onSearch, onSelect, searchKeyword, expandItemValues, defaultExpandItemValues, defaultExpandAll, onExpand, onClose, locale: override } = props;
  const { locale } = useCustom();
  const words = { ...locale, ...override };
  const [current, setCurrent] = useControlled<any[]>(value === null ? [] : value, defaultValue);
  const [keyword, setKeyword] = React.useState('');
  const tree = buildTree(props.data ?? [], props);
  const all = flatten(tree);
  const [expanded, setExpanded] = useControlled<any[]>(expandItemValues, defaultExpandItemValues ?? (defaultExpandAll ? all.filter(n => n.children).map(n => n.value) : []));
  const chosen = current.map(v => all.find(n => n.value === v)).filter(Boolean) as TreeNode[];
  const summary = <>{chosen.map((n, i) => <React.Fragment key={String(n.value)}>{i > 0 && ', '}{n.label}</React.Fragment>)}{countable && <span className="pg-picker-count">{chosen.length}</span>}</>;
  const update = (next: any[], e: React.SyntheticEvent) => { setCurrent(next); onChange?.(next, e); onCascadeChange?.(next, uncheckableItemValues); };
  const { onChange: _c, onSelect: _s, ...shell } = props;
  return (
    <PickerShell {...shell} ref={ref} haspopup="tree" hasValue={!!chosen.length} display={renderValue && chosen.length ? renderValue(current, chosen.map(n => n.item), summary) : summary}
      onClose={() => { setKeyword(''); onClose?.(); }}
      onClear={e => update([], e)}
      popup={() => (
        <>
          {searchable && <SearchBox value={keyword} placeholder={words.search} onChange={(v, e) => { setKeyword(v); onSearch?.(v, e); }} />}
          <TreeView {...props} label={undefined} className={undefined} style={undefined} id={undefined} height={treeHeight} searchKeyword={searchKeyword ?? keyword} multiple cascade={cascade} checked={current}
            expandItemValues={expanded} onExpand={(v, n) => { setExpanded(v); onExpand?.(v, n); }} onSelect={onSelect}
            onPick={(n, t, e) => update(toggleChecked(t, current, n, x => cascade && !uncheckableItemValues.includes(x.value)), e)} />
        </>
      )} />
  );
});
