import * as React from 'react';
import { cx, toCss, useControlled } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight } from '../internal/icons';
import { useCustom } from '../CustomProvider';

export type RowData = Record<string, any>;
export type SortType = 'asc' | 'desc';

export interface CellProps extends Omit<React.TdHTMLAttributes<HTMLTableCellElement>, 'children'> {
  /** Field of the row to show. */
  dataKey?: string;
  /** The row. */ rowData?: RowData;
  /** Position of the row. */ rowIndex?: number;
  /** Cell content, or a function of the row. */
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
  /** Horizontal alignment. */
  align?: 'left' | 'center' | 'right';
  /** Vertical alignment. */ verticalAlign?: 'top' | 'middle' | 'bottom';
  /** Width in pixels. */
  width?: number;
  /** Smallest width in pixels. */ minWidth?: number;
  /** Accepted for React Suite compatibility; has no effect. */ flexGrow?: number;
  /** Keeps the column in place while scrolling sideways. */
  fixed?: boolean | 'left' | 'right';
  /** Shows the whole text on hover. */ fullText?: boolean;
  /** The header sorts by this column. */ sortable?: boolean;
  /** Column that shows the tree toggle. */ treeCol?: boolean;
  /** The column can be dragged wider. */ resizable?: boolean;
  /** Columns the cell covers. */
  colSpan?: number;
  /** Returns how many rows the cell covers. */ rowSpan?: (rowData: any) => number | undefined;
  /** Called with the new width. */
  onResize?: (width: number, dataKey?: string) => void;
  /** Cell content, or a function of the row. */
  children?: React.ReactNode;
}
export function Column(_: ColumnProps): null { return null; }
export function ColumnGroup(_: {
  /** Heading content. */ header?: React.ReactNode;
  /** Cell content, or a function of the row. */ children?: React.ReactNode;
  /** Horizontal alignment. */ align?: ColumnProps['align'] }): null { return null; }

export interface TableProps extends Omit<BaseProps, 'children' | 'onScroll'> {
  /** The rows. */
  data?: readonly RowData[];
  /** Height of the table. */
  height?: number;
  /** Smallest height. */ minHeight?: number;
  /** Largest height. */ maxHeight?: number;
  /** Width in pixels. */ width?: number;
  /** Grows to fit the rows. */
  autoHeight?: boolean;
  /** Fills the parent's height. */ fillHeight?: boolean;
  /** Draws an outer border. */
  bordered?: boolean;
  /** Draws lines between cells. */ cellBordered?: boolean;
  /** Highlights the row under the pointer. */ hover?: boolean;
  /** Lets cell text wrap. */ wordWrap?: boolean | 'break-all' | 'break-word' | 'keep-all';
  /** Shows the heading row. */
  showHeader?: boolean;
  /** Keeps the header visible while the page scrolls. */ affixHeader?: boolean | number;
  /** Field that identifies a row. */
  rowKey?: string;
  /** Height of each row. */ rowHeight?: number | ((rowData?: any) => number);
  /** Height of the heading row. */ headerHeight?: number;
  /** Extra CSS class per row. */
  rowClassName?: string | ((rowData: any, rowIndex: number) => string);
  /** Shows a spinner over the table. */
  loading?: boolean;
  /** Column being sorted. */
  sortColumn?: string;
  /** Sort direction. */ sortType?: SortType;
  /** Direction used on the first click. */ defaultSortType?: SortType;
  /** Called when a heading is clicked. */
  onSortColumn?: (dataKey: string, sortType: SortType) => void;
  /** Rows with `children` can be opened. */
  isTree?: boolean;
  /** Opens every row at first. */ defaultExpandAllRows?: boolean;
  /** Keys of open rows. */
  expandedRowKeys?: React.Key[];
  /** Rows open at first. */ defaultExpandedRowKeys?: React.Key[];
  /** Called when a row opens or closes. */
  onExpandChange?: (expanded: boolean, rowData: any) => void;
  /** Height of the expanded area. */
  rowExpandedHeight?: number;
  /** Content under an opened row. */ renderRowExpanded?: (rowData?: any) => React.ReactNode;
  /** Custom tree button. */
  renderTreeToggle?: (icon: React.ReactNode, rowData?: any, expanded?: boolean) => React.ReactNode;
  /** Wraps each row. */
  renderRow?: (children?: React.ReactNode, rowData?: any) => React.ReactNode;
  /** Shown when there are no rows. */
  renderEmpty?: (info: React.ReactNode) => React.ReactNode;
  /** Shown while loading. */
  renderLoading?: (loading: React.ReactNode) => React.ReactNode;
  /** Called when a row is clicked. */
  onRowClick?: (rowData: any, event: React.MouseEvent) => void;
  /** Called on right click. */
  onRowContextMenu?: (rowData: any, event: React.MouseEvent) => void;
  /** Called as the table scrolls. */
  onScroll?: (scrollX: number, scrollY: number) => void;
  /** Cell content, or a function of the row. */
  children?: React.ReactNode;
}

interface Col extends ColumnProps {
  /** Heading content. */ header: React.ReactElement<any>;
  /** The cell template. */ cell: React.ReactElement<CellProps>;
  /** Heading shared by several columns. */ group?: React.ReactNode }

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

  const rows: Array<{
  /** The row. */ row: RowData;
  /** Level in a tree, from 0. */ depth: number }> = [];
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
