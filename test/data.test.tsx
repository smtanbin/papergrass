import { render, screen, fireEvent, act } from '@testing-library/react';
import { Button, Card, Toggle, Table, Calendar, Accordion, Badge, Message, toaster, Progress, formatDate, parseDate } from 'papergrass';
import { addMonths } from '../src/internal/date';

const { Column, HeaderCell, Cell } = Table;

test('empty table shows an empty state', () => {
  render(<Table data={[]}><Column><HeaderCell>Name</HeaderCell><Cell dataKey="name" /></Column></Table>);
  expect(screen.getByText('No data found')).toBeInTheDocument();
});
test('table renders nested keys, sorts and expands trees', () => {
  const onSort = vi.fn();
  render(
    <Table isTree rowKey="id" onSortColumn={onSort} data={[{ id: 1, who: { name: 'A' }, children: [{ id: 2, who: { name: 'B' } }] }]}>
      <Column sortable><HeaderCell>Name</HeaderCell><Cell dataKey="who.name" /></Column>
    </Table>,
  );
  expect(screen.queryByText('B')).toBeNull();
  fireEvent.click(screen.getByLabelText('Expand row'));
  expect(screen.getByText('B')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Name' }));
  expect(onSort).toHaveBeenCalledWith('who.name', 'asc');
});
test('month arithmetic clamps the day', () => {
  expect(formatDate(addMonths(new Date(2026, 0, 31), 1), 'yyyy-MM-dd')).toBe('2026-02-28');
});
test('parseDate rejects impossible and partial dates', () => {
  expect(parseDate('2026-02-30', 'yyyy-MM-dd')).toBeNull();
  expect(parseDate('2026-02', 'yyyy-MM-dd')).toBeNull();
  expect(parseDate('12:05 PM', 'hh:mm aa')?.getHours()).toBe(12);
});
test('calendar: controlled value stays selected after a click', () => {
  const onChange = vi.fn();
  const { container } = render(<Calendar value={new Date(2026, 4, 10)} onChange={onChange} />);
  fireEvent.click(screen.getByLabelText(new Date(2026, 4, 12).toDateString()));
  expect(onChange).toHaveBeenCalled();
  expect(container.querySelector('.pg-selected')).toHaveTextContent('10');
});
test('accordion opens one panel at a time', () => {
  render(<Accordion><Accordion.Panel eventKey={1} header="one">first</Accordion.Panel><Accordion.Panel eventKey={2} header="two">second</Accordion.Panel></Accordion>);
  fireEvent.click(screen.getByText('one'));
  fireEvent.click(screen.getByText('two'));
  expect(screen.queryByText('first')).toBeNull();
  expect(screen.getByText('second')).toBeInTheDocument();
});
test('badge caps the count and progress clamps', () => {
  render(<><Badge content={120} /><Progress.Line percent={140} /></>);
  expect(screen.getByText('99+')).toBeInTheDocument();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
});
test('toaster pushes and removes a message', async () => {
  let key = '';
  await act(async () => { key = toaster.push(<Message duration={0}>saved</Message>, { duration: 0 }); });
  expect(screen.getByText('saved')).toBeInTheDocument();
  await act(async () => toaster.remove(key));
  expect(screen.queryByText('saved')).toBeNull();
});

test('paper is on for toggles and solid buttons, not cards, and can be switched', () => {
  const { container } = render(<><Toggle /><Toggle paper={false} /><Button>White</Button><Button appearance="primary">Green</Button><Button appearance="primary" paper={false}>Plain</Button><Button appearance="ghost">Ghost</Button><Card>Plain</Card><Card paper>Paper</Card></>);
  const on = (s: string) => Array.from(container.querySelectorAll(s), e => e.classList.contains('pg-paper'));
  expect(on('.pg-toggle')).toEqual([true, false]);
  expect(on('.pg-btn')).toEqual([true, true, false, false]);
  expect(on('.pg-card')).toEqual([false, true]);
});
