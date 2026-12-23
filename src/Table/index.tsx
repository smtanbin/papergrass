import * as React from 'react';
import { cx, toCss, useControlled } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight } from '../internal/icons';
import { useCustom } from '../CustomProvider';

export type RowData = Record<string, any>;
export type SortType = 'asc' | 'desc';

export interface CellProps extends Omit<React.TdHTMLAttributes<HTMLTableCellElement>, 'children'> {
  dataKey?: string; rowData?: RowData; rowIndex?: number;
  children?: React.ReactNode | ((rowData: any, rowIndex: number) => React.ReactNode);
}
const read = (row: RowData | undefined, key?: string) => key?.split('.').reduce<any>((v, k) => v?.[k], row);

export function Cell({ dataKey, rowData, rowIndex = 0, children, className, ...rest }: CellProps) {
  return <div {...rest} className={cx('pg-table-cell', className)}>{typeof children === 'function' ? children(rowData, rowIndex) : children ?? (read(rowData, dataKey) as React.ReactNode)}</div>;
}
export function HeaderCell({ children, className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx('pg-table-cell', className)}>{children}</div>;
}

export interface ColumnProps {
  align?: 'left' | 'center' | 'right'; verticalAlign?: 'top' | 'middle' | 'bottom';
  width?: number; minWidth?: number; flexGrow?: number;
  fixed?: boolean | 'left' | 'right'; fullText?: boolean; sortable?: boolean; treeCol?: boolean; resizable?: boolean;
  colSpan?: number; rowSpan?: (rowData: any) => number | undefined;
  onResize?: (width: number, dataKey?: string) => void;
  children?: React.ReactNode;
}
export function Column(_: ColumnProps): null { return null; }
export function ColumnGroup(_: { header?: React.ReactNode; children?: React.ReactNode; align?: ColumnProps['align'] }): null { return null; }

export interface TableProps extends Omit<BaseProps, 'children' | 'onScroll'> {
  data?: readonly RowData[];
  height?: number; minHeight?: number; maxHeight?: number; width?: number;
  autoHeight?: boolean; fillHeight?: boolean;
  bordered?: boolean; cellBordered?: boolean; hover?: boolean; wordWrap?: boolean | 'break-all' | 'break-word' | 'keep-all';
  showHeader?: boolean; affixHeader?: boolean | number;
  rowKey?: string; rowHeight?: number | ((rowData?: any) => number); headerHeight?: number;
  rowClassName?: string | ((rowData: any, rowIndex: number) => string);
  loading?: boolean;
  sortColumn?: string; sortType?: SortType; defaultSortType?: SortType;
  onSortColumn?: (dataKey: string, sortType: SortType) => void;
  isTree?: boolean; defaultExpandAllRows?: boolean;
  expandedRowKeys?: React.Key[]; defaultExpandedRowKeys?: React.Key[];
  onExpandChange?: (expanded: boolean, rowData: any) => void;
  rowExpandedHeight?: number; renderRowExpanded?: (rowData?: any) => React.ReactNode;
  renderTreeToggle?: (icon: React.ReactNode, rowData?: any, expanded?: boolean) => React.ReactNode;
  renderRow?: (children?: React.ReactNode, rowData?: any) => React.ReactNode;
  renderEmpty?: (info: React.ReactNode) => React.ReactNode;
  renderLoading?: (loading: React.ReactNode) => React.ReactNode;
  onRowClick?: (rowData: any, event: React.MouseEvent) => void;
  onRowContextMenu?: (rowData: any, event: React.MouseEvent) => void;
  onScroll?: (scrollX: number, scrollY: number) => void;
  children?: React.ReactNode;
}

interface Col extends ColumnProps { header: React.ReactElement<any>; cell: React.ReactElement<CellProps>; group?: React.ReactNode }

function columnsOf(children: React.ReactNode, group?: React.ReactNode): Col[] {
  return React.Children.toArray(children).flatMap((child): Col[] => {
    if (!React.isValidElement(child)) return [];
    const props = child.props as any;
    if (child.type === ColumnGroup) return columnsOf(props.children, props.header);
    if (child.type === React.Fragment) return columnsOf(props.children, group);
    const [header, cell] = React.Children.toArray(props.children) as React.ReactElement<any>[];
    return header && cell ? [{ ...props, header, cell, group }] : [];
  });
}

const BaseTable = React.forwardRef<HTMLDivElement, TableProps>(function Table(
  { as: As = 'div', classPrefix, className, style, data = [], height = 200, minHeight, maxHeight, width, autoHeight, fillHeight, bordered, cellBordered, hover = true, wordWrap, showHeader = true, affixHeader, rowKey = 'id', rowHeight = 46, headerHeight = 40, rowClassName, loading, sortColumn, sortType, defaultSortType = 'asc', onSortColumn, isTree, defaultExpandAllRows, expandedRowKeys, defaultExpandedRowKeys, onExpandChange, rowExpandedHeight = 100, renderRowExpanded, renderTreeToggle, renderRow, renderEmpty, renderLoading, onRowClick, onRowContextMenu, onScroll, children, ...rest }, ref,
) {
  const { locale } = useCustom();
  const cols = columnsOf(children);
  const allKeys = (rows: readonly RowData[]): React.Key[] => rows.flatMap(r => (r.children ? [r[rowKey], ...allKeys(r.children)] : []));
  const [expanded, setExpanded] = useControlled<React.Key[]>(expandedRowKeys, defaultExpandedRowKeys ?? (defaultExpandAllRows ? allKeys(data) : []));
  const [widths, setWidths] = React.useState<Record<number, number>>({});

  const toggle = (row: RowData) => {
    const key = row[rowKey];
    const open = expanded.includes(key);
    setExpanded(open ? expanded.filter(k => k !== key) : [...expanded, key]);
    onExpandChange?.(!open, row);
  };

  const rows: Array<{ row: RowData; depth: number }> = [];
  const walk = (list: readonly RowData[], depth: number) => list.forEach(row => {
    rows.push({ row, depth });
    if (isTree && row.children && expanded.includes(row[rowKey])) walk(row.children, depth + 1);
  });
  walk(data, 0);

  // Sticky offsets for fixed columns, computed from each side.
  const offsets = cols.map((c, i) => {
    if (!c.fixed) return undefined;
    const right = c.fixed === 'right';
    const side = right ? cols.slice(i + 1) : cols.slice(0, i);
    return { [right ? 'right' : 'left']: side.filter(o => o.fixed && (o.fixed === 'right') === right).reduce((s, o) => s + (widths[cols.indexOf(o)] ?? o.width ?? 100), 0) };
  });
  const colStyle = (c: Col, i: number): React.CSSProperties => ({
    width: widths[i] ?? c.width, minWidth: widths[i] ?? c.minWidth ?? c.width, textAlign: c.align, verticalAlign: c.verticalAlign,
    ...offsets[i],
  });
  const colClass = (c: Col) => cx({ 'pg-fixed': !!c.fixed, 'pg-fulltext': c.fullText });

  const sort = (key: string) => onSortColumn?.(key, sortColumn === key ? (sortType === 'asc' ? 'desc' : 'asc') : defaultSortType);

  const resize = (i: number, c: Col) => (e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    const start = e.clientX;
    const base = (e.currentTarget.parentElement as HTMLElement).offsetWidth;
    let next = base;
    const move = (ev: PointerEvent) => { next = Math.max(40, base + ev.clientX - start); setWidths(w => ({ ...w, [i]: next })); };
    const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); c.onResize?.(next, c.cell.props.dataKey); };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };

  const hasGroups = cols.some(c => c.group);
  const skip: number[] = cols.map(() => 0);
  const empty = <div className="pg-table-empty">{locale.emptyMessage}</div>;
  const spinner = <div className="pg-loader-center pg-loader-backdrop pg-loader" role="status"><span className="pg-spinner" /><span className="pg-sr-only">{locale.loading}</span></div>;

  return (
    <As {...rest} ref={ref} className={cx(classPrefix ?? 'pg-table', { 'pg-bordered': bordered, 'pg-cell-bordered': cellBordered, 'pg-hover': hover, 'pg-wrap': wordWrap, 'pg-affix-header': affixHeader }, className)}
      style={{ width, height: autoHeight ? undefined : fillHeight ? '100%' : height, minHeight, maxHeight, ...style }}>
      <div className="pg-table-scroll" onScroll={e => onScroll?.(e.currentTarget.scrollLeft, e.currentTarget.scrollTop)}>
        <table>
          {showHeader && (
            <thead>
              {hasGroups && <tr>{cols.map((c, i) => (i > 0 && c.group && cols[i - 1].group === c.group ? null :
                <th key={i} colSpan={c.group ? cols.filter(o => o.group === c.group).length : 1}>{c.group}</th>))}</tr>}
              <tr style={{ height: headerHeight }}>
                {cols.map((c, i) => {
                  const key = c.cell.props.dataKey;
                  const sorted = key && sortColumn === key;
                  return (
                    <th key={i} style={colStyle(c, i)} className={colClass(c)} aria-sort={sorted ? (sortType === 'desc' ? 'descending' : 'ascending') : undefined}>
                      {c.sortable && key
                        ? <button type="button" className="pg-table-sort" onClick={() => sort(key)}>{c.header}{sorted && (sortType === 'desc' ? <ArrowDown /> : <ArrowUp />)}</button>
                        : c.header}
                      {c.resizable && <span className="pg-table-resize" onPointerDown={resize(i, c)} />}
                    </th>
                  );
                })}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map(({ row, depth }, rowIndex) => {
              const key = row[rowKey] ?? rowIndex;
              const open = expanded.includes(row[rowKey]);
              let covered = 0;
              const cells = cols.map((c, i) => {
                if (skip[i] > 0) { skip[i]--; return null; }
                if (covered > 0) { covered--; return null; }
                const span = c.rowSpan?.(row);
                if (span && span > 1) skip[i] = span - 1;
                if (c.colSpan && c.colSpan > 1 && (read(row, c.cell.props.dataKey) ?? '') !== '') covered = c.colSpan - 1;
                const first = c.treeCol || (i === 0 && !cols.some(o => o.treeCol));
                const content = React.cloneElement(c.cell, { rowData: row, rowIndex, onClick: c.cell.props.onClick });
                const hasChildren = isTree && !!row.children;
                const icon = <button type="button" className="pg-close" aria-expanded={open} aria-label={open ? 'Collapse row' : 'Expand row'} onClick={e => { e.stopPropagation(); toggle(row); }}>{open ? <ChevronDown /> : <ChevronRight />}</button>;
                return (
                  <td key={i} rowSpan={span} colSpan={covered ? covered + 1 : undefined} style={colStyle(c, i)} className={colClass(c)}>
                    {isTree && first
                      ? <span className="pg-table-tree" style={{ paddingLeft: depth * 20 }}>{hasChildren ? (renderTreeToggle ? <span onClick={() => toggle(row)}>{renderTreeToggle(icon, row, open)}</span> : icon) : <span className="pg-table-tree-spacer" />}{content}</span>
                      : content}
                  </td>
                );
              });
              const tr = (
                <tr style={{ height: typeof rowHeight === 'function' ? rowHeight(row) : rowHeight }}
                  className={typeof rowClassName === 'function' ? rowClassName(row, rowIndex) : rowClassName}
                  onClick={e => { onRowClick?.(row, e); if (renderRowExpanded && expandedRowKeys === undefined) toggle(row); }}
                  onContextMenu={e => onRowContextMenu?.(row, e)}>{cells}</tr>
              );
              return (
                <React.Fragment key={key}>
                  {renderRow ? renderRow(tr, row) : tr}
                  {renderRowExpanded && open && <tr className="pg-table-expanded"><td colSpan={cols.length}><div style={{ height: rowExpandedHeight, overflow: 'auto' }}>{renderRowExpanded(row)}</div></td></tr>}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
        {!rows.length && !loading && (renderEmpty ? renderEmpty(empty) : empty)}
      </div>
      {loading && (renderLoading ? renderLoading(spinner) : spinner)}
    </As>
  );
});
export const Table = Object.assign(BaseTable, { Column, ColumnGroup, Cell, HeaderCell });
