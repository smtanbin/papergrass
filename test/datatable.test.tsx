import { render, screen, fireEvent } from '@testing-library/react';
import { DataTable, Table, toCSV, toPDF } from 'papergrass';

const data = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: `Person ${i + 1}`, score: (i * 7) % 25 }));
const columns = [{ key: 'name', title: 'Name' }, { key: 'score', title: 'Score' }];
const firstCells = () => screen.getAllByRole('row').slice(1).map(r => r.querySelector('td')!.textContent);

test('pages, searches from page one and shows a message when nothing matches', () => {
  render(<DataTable data={data} columns={columns} />);
  expect(firstCells()).toHaveLength(10);
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(firstCells()[0]).toBe('Person 11');
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'person 2' } });
  expect(firstCells()[0]).toBe('Person 2');
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
  expect(screen.getByText('No data found')).toBeInTheDocument();
});
test('sorts numbers as numbers, both directions, with blanks last', () => {
  render(<DataTable data={[{ id: 1, n: 10 }, { id: 2, n: null }, { id: 3, n: 9 }]} columns={[{ key: 'n' }]} />);
  fireEvent.click(screen.getByRole('button', { name: 'n' }));
  expect(firstCells()).toEqual(['9', '10', '']);
  fireEvent.click(screen.getByRole('button', { name: 'n' }));
  expect(firstCells()).toEqual(['10', '9', '']);
});
test('takes Table.Column children like the table does', () => {
  render(
    <DataTable data={data} pageSize={5}>
      <Table.Column flexGrow={1}><Table.HeaderCell>Name</Table.HeaderCell><Table.Cell dataKey="name" /></Table.Column>
    </DataTable>,
  );
  expect(firstCells()).toHaveLength(5);
  expect(screen.getByRole('button', { name: 'Name' })).toBeInTheDocument();
});
test('CSV quotes values and defuses formulas but keeps negative numbers', () => {
  expect(toCSV({ headers: ['a', 'b'], rows: [['x,"y"', '=1+1'], ['-5', 'line\nbreak']] })).toBe('a,b\r\n"x,""y""",\'=1+1\r\n-5,"line\nbreak"');
});
test('PDF holds every row over several pages', () => {
  const text = String.fromCharCode(...toPDF({ title: 'People (all)', headers: ['Name'], rows: data.concat(data, data).map(r => [r.name]) }));
  expect(text.startsWith('%PDF-1.4')).toBe(true);
  expect(text).toContain('(People \\(all\\))');
  expect(text).toContain('/Count 3');
  expect(text.match(/\(Person 25\)/g)).toHaveLength(3);
});
test('download buttons are off when there is nothing to download', () => {
  render(<DataTable data={[]} columns={columns} />);
  expect(screen.getByRole('button', { name: 'Download CSV' })).toBeDisabled();
});
