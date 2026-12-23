import * as React from 'react';
import { cx, textOf, useControlled } from '../internal/utils';
import { formatDate } from '../internal/date';
import { SearchIcon } from '../internal/icons';
import { useCustom } from '../CustomProvider';
import { Button } from '../Button';
import { Input, InputGroup } from '../Input';
import { Pagination } from '../Navigation';
import { Column, ColumnGroup, ColumnProps, RowData, SortType, Table, TableProps } from '../Table';
import { download, ExportData, toCSV, toPDF } from './export';

export { toCSV, toPDF } from './export';

export interface DataColumn<Row extends RowData = any> extends Omit<ColumnProps, 'children' | 'sortable'> {
  /** Field of the row to show; dots reach into nested objects. */
  key: string;
  /** Heading text, also used in downloads. Defaults to the key. */
  title?: string;
  /** Custom cell content. Downloads and search use `value`, not this. */
  render?: (value: any, row: Row, rowIndex: number) => React.ReactNode;
  /** The value used to sort, search and download, when it is not `row[key]`. */
  value?: (row: Row) => unknown;
  /** Set false to stop sorting by this column. */
  sortable?: boolean;
  /** Set false to leave this column out of search. */
  searchable?: boolean;
  /** Set false to leave this column out of downloads, e.g. a column of buttons. */
  exportable?: boolean;
}

export interface DataTableProps<Row extends RowData = any> extends Omit<TableProps, 'data' | 'children'> {
  /** All rows. Search, sort and paging happen in the browser. */
  data: readonly Row[];
  /** Columns to show. Alternatively pass `Table.Column` children. */
  columns?: DataColumn<Row>[];
  /** `Table.Column` elements, used when `columns` is not given. */
  children?: React.ReactNode;
  /** Shows the search box. Default true. */
  searchable?: boolean;
  /** Text in the empty search box. */
  searchPlaceholder?: string;
  /** Splits rows into pages. Default true. */
  pagination?: boolean;
  /** Rows per page at first. Default 10. */
  pageSize?: number;
  /** Choices in the rows-per-page menu. */
  pageSizeOptions?: number[];
  /** Download buttons to show; false hides them. Default both. */
  downloads?: Array<'csv' | 'pdf'> | false;
  /** Downloaded file name, without extension. Default "data". */
  fileName?: string;
  /** Heading printed on the PDF. */
  title?: string;
  /** Extra controls placed in the toolbar. */
  toolbar?: React.ReactNode;
}

interface Resolved extends DataColumn {
  /** Heading content. */ header: React.ReactNode;
  /** The `Table.Cell` element, if one was given. */ cell?: React.ReactElement<any> }

const read = (row: RowData, key: string) => key.split('.').reduce<any>((v, k) => v?.[k], row);

/** Turns `Table.Column` children into the same shape as `columns`. */
function fromChildren(children: React.ReactNode): Resolved[] {
  return React.Children.toArray(children).flatMap((child): Resolved[] => {
    if (!React.isValidElement(child)) return [];
    const props = child.props as any;
    if (child.type === ColumnGroup || child.type === React.Fragment) return fromChildren(props.children);
    const [header, cell] = React.Children.toArray(props.children) as React.ReactElement<any>[];
    if (!header || !cell) return [];
    const { children: _, ...column } = props;
    const key: string = cell.props.dataKey ?? '';
    const headerContent = header.props.children;
    return [{ ...column, key, header: headerContent, cell, title: textOf(headerContent) || key, sortable: !!key && column.sortable !== false, exportable: !!key, searchable: !!key }];
  });
}

const asText = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : formatDate(v, v.getHours() || v.getMinutes() ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd');
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v)) return v.map(asText).join('; ');
  return typeof v === 'object' ? JSON.stringify(v) : String(v);
};
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase();
const blank = (v: unknown) => v === null || v === undefined || v === '';
function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return asText(a).localeCompare(asText(b), undefined, { numeric: true, sensitivity: 'base' });
}

export function DataTable<Row extends RowData = any>({
  data, columns, children, searchable = true, searchPlaceholder, pagination = true, pageSize = 10, pageSizeOptions = [10, 20, 50, 100],
  downloads = ['csv', 'pdf'], fileName = 'data', title, toolbar, className, sortColumn, sortType, defaultSortType = 'asc', onSortColumn, autoHeight, height, fillHeight, ...table
}: DataTableProps<Row>) {
  const { locale } = useCustom();
  const cols: Resolved[] = columns ? columns.map(c => ({ ...c, header: c.title ?? c.key })) : fromChildren(children);
  const [query, setQuery] = React.useState('');
  const [sortKey, setSortKey] = useControlled<string | undefined>(sortColumn, undefined);
  const [direction, setDirection] = useControlled<SortType>(sortType, defaultSortType);
  const [limit, setLimit] = React.useState(pageSize);
  const [page, setPage] = React.useState(1);

  const valueOf = (c: Resolved, row: Row) => (c.value ? c.value(row) : read(row, c.key));
  const q = fold(query.trim());
  const found = q ? data.filter(row => cols.some(c => c.searchable !== false && fold(asText(valueOf(c, row))).includes(q))) : data;
  const by = cols.find(c => c.key === sortKey);
  const sorted = by
    ? [...found].sort((x, y) => {
      const a = valueOf(by, x), b = valueOf(by, y);
      // Empty values go last in both directions.
      if (blank(a) || blank(b)) return Number(blank(a)) - Number(blank(b));
      return compare(a, b) * (direction === 'desc' ? -1 : 1);
    })
    : found;
  const pages = pagination ? Math.max(1, Math.ceil(sorted.length / limit)) : 1;
  const current = Math.min(page, pages);
  const shown = pagination ? sorted.slice((current - 1) * limit, current * limit) : sorted;

  const save = (kind: 'csv' | 'pdf') => {
    const out = cols.filter(c => c.exportable !== false);
    const contents: ExportData = { title, headers: out.map(c => c.title ?? c.key), rows: sorted.map(row => out.map(c => asText(valueOf(c, row)))) };
    if (kind === 'csv') download(`${fileName}.csv`, '\ufeff' + toCSV(contents), 'text/csv;charset=utf-8');
    else download(`${fileName}.pdf`, toPDF(contents), 'application/pdf');
  };

  return (
    <div className={cx('pg-datatable', className)}>
      {(searchable || downloads || toolbar) && (
        <div className="pg-datatable-toolbar">
          {searchable && (
            <InputGroup inside className="pg-datatable-search">
              <Input type="search" aria-label={locale.search} placeholder={searchPlaceholder ?? locale.search} value={query} onChange={v => { setQuery(v); setPage(1); }} />
              <InputGroup.Addon><SearchIcon /></InputGroup.Addon>
            </InputGroup>
          )}
          <div className="pg-datatable-actions">
            {toolbar}
            {downloads && downloads.map(kind => <Button key={kind} size="sm" disabled={!sorted.length || table.loading} onClick={() => save(kind)}>Download {kind.toUpperCase()}</Button>)}
          </div>
        </div>
      )}
      <Table bordered {...table} data={shown} autoHeight={autoHeight ?? (height === undefined && !fillHeight)} height={height} fillHeight={fillHeight}
        sortColumn={sortKey} sortType={direction}
        onSortColumn={key => {
          const next: SortType = sortKey === key ? (direction === 'asc' ? 'desc' : 'asc') : defaultSortType;
          setSortKey(key); setDirection(next); setPage(1); onSortColumn?.(key, next);
        }}>
        {cols.map((c, i) => {
          const { key, title: _t, header, cell, render, value: _v, searchable: _s, exportable: _e, sortable, ...column } = c;
          return (
            <Column key={key || i} flexGrow={column.width ? undefined : 1} {...column} sortable={sortable !== false}>
              <Table.HeaderCell>{header}</Table.HeaderCell>
              {cell ?? <Table.Cell dataKey={key}>{render
                ? (row: Row, index: number) => render(read(row, key), row, index)
                : (row: Row) => asText(valueOf(c, row))}</Table.Cell>}
            </Column>
          );
        })}
      </Table>
      {pagination && (
        <div className="pg-datatable-pages">
          <Pagination total={sorted.length} limit={limit} activePage={current} onChangePage={setPage} onChangeLimit={v => { setLimit(v); setPage(1); }}
            limitOptions={pageSizeOptions.includes(pageSize) ? pageSizeOptions : [pageSize, ...pageSizeOptions].sort((a, b) => a - b)}
            layout={['total', '-', 'limit', 'pager']} prev next first last ellipsis boundaryLinks maxButtons={5} size="sm" />
        </div>
      )}
    </div>
  );
}
