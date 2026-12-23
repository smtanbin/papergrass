import { render, screen, fireEvent, act, renderHook } from '@testing-library/react';
import { SelectPicker, CheckPicker, TagInput, AutoComplete, InputPicker, CheckTree, Tree, Cascader, DatePicker, DateRangePicker, DateInput, useAsyncSearch, toggleChecked, buildTree, WheelDatePicker } from 'papergrass';

const data = [{ label: 'Apple', value: 'a' }, { label: 'Banana', value: 'b' }];
const tree = [{ label: 'Root', value: 'r', children: [{ label: 'One', value: '1' }, { label: 'Two', value: '2' }] }];
const open = () => fireEvent.click(screen.getByRole('combobox'));

test('select picker searches, picks with the keyboard and clears', () => {
  const onChange = vi.fn();
  render(<SelectPicker data={data} onChange={onChange} />);
  open();
  fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'ban' } });
  expect(screen.getAllByRole('option')).toHaveLength(1);
  fireEvent.keyDown(screen.getByLabelText('Search'), { key: 'Enter' });
  expect(onChange.mock.lastCall![0]).toBe('b');
  expect(screen.queryByRole('listbox')).toBeNull();
  fireEvent.click(screen.getByLabelText('Clear'));
  expect(onChange.mock.lastCall![0]).toBeNull();
});
test('pickers with no data show a message', () => {
  render(<SelectPicker data={[]} />);
  open();
  expect(screen.getByText('No results found')).toBeInTheDocument();
});
test('readOnly picker does not open; controlled value wins', () => {
  render(<SelectPicker data={data} value="a" readOnly />);
  open();
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(screen.getByRole('combobox')).toHaveTextContent('Apple');
});
test('check picker accumulates values', () => {
  const onChange = vi.fn();
  render(<CheckPicker data={data} onChange={onChange} />);
  open();
  fireEvent.click(screen.getByRole('option', { name: 'Apple' }));
  fireEvent.click(screen.getByRole('option', { name: 'Banana' }));
  expect(onChange.mock.lastCall![0]).toEqual(['a', 'b']);
});
test('input picker creates an option', () => {
  const onCreate = vi.fn();
  render(<InputPicker data={data} creatable onCreate={onCreate} />);
  open();
  fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'Kiwi' } });
  fireEvent.click(screen.getByRole('option', { name: 'Kiwi' }));
  expect(onCreate.mock.calls[0][0]).toBe('Kiwi');
  expect(screen.getByRole('combobox')).toHaveTextContent('Kiwi');
});
test('tag input ignores duplicates', () => {
  const onChange = vi.fn();
  render(<TagInput defaultValue={['x']} onChange={onChange} aria-label="tags" />);
  const input = screen.getByLabelText('tags');
  for (const v of ['x', 'y']) { fireEvent.change(input, { target: { value: v } }); fireEvent.keyDown(input, { key: 'Enter' }); }
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0][0]).toEqual(['x', 'y']);
});
test('autocomplete selects a suggestion', () => {
  const onChange = vi.fn();
  render(<AutoComplete data={['alpha', 'beta']} onChange={onChange} />);
  const input = screen.getByRole('combobox');
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: 'al' } });
  fireEvent.click(screen.getByRole('option'));
  expect(input).toHaveValue('alpha');
});
test('cascading check values collapse into the parent', () => {
  const nodes = buildTree(tree, {});
  const one = nodes[0].children![0], two = nodes[0].children![1];
  const after = toggleChecked(nodes, ['1'], two, () => true);
  expect(after).toEqual(['r']);
  expect(toggleChecked(nodes, after, one, () => true)).toEqual(['2']);
});
test('tree expands with the keyboard and check tree marks mixed', () => {
  render(<><Tree data={tree} aria-label="t" /><CheckTree data={tree} defaultExpandAll defaultValue={['1']} aria-label="c" /></>);
  const [root] = screen.getAllByRole('treeitem');
  fireEvent.keyDown(root, { key: 'ArrowRight' });
  expect(root).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getAllByRole('treeitem', { name: /Root/ })[1]).toHaveAttribute('aria-checked', 'mixed');
});
test('cascader picks a leaf', () => {
  const onChange = vi.fn();
  render(<Cascader data={tree} onChange={onChange} />);
  open();
  fireEvent.click(screen.getByRole('treeitem', { name: 'Root' }));
  fireEvent.click(screen.getByRole('treeitem', { name: 'Two' }));
  expect(onChange.mock.lastCall![0]).toBe('2');
});
test('date picker applies on OK only', () => {
  const onChange = vi.fn();
  render(<DatePicker defaultValue={new Date(2026, 0, 10)} onChange={onChange} />);
  open();
  fireEvent.click(screen.getByLabelText(new Date(2026, 0, 20).toDateString()));
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'OK' }));
  expect(onChange.mock.lastCall![0].getDate()).toBe(20);
});
test('range picker orders a backwards selection', () => {
  const onChange = vi.fn();
  render(<DateRangePicker oneTap showOneCalendar defaultCalendarValue={[new Date(2026, 0, 1), new Date(2026, 0, 2)]} onChange={onChange} />);
  open();
  fireEvent.click(screen.getByLabelText(new Date(2026, 0, 20).toDateString()));
  fireEvent.click(screen.getByLabelText(new Date(2026, 0, 5).toDateString()));
  expect(onChange.mock.lastCall![0].map((d: Date) => d.getDate())).toEqual([5, 20]);
});
test('date input waits for a real date', () => {
  const onChange = vi.fn();
  render(<DateInput onChange={onChange} aria-label="d" />);
  fireEvent.change(screen.getByLabelText('d'), { target: { value: '2026-02-3' } });
  onChange.mockClear();
  fireEvent.change(screen.getByLabelText('d'), { target: { value: '2026-02-30' } });
  expect(onChange).not.toHaveBeenCalled();
});
test('useAsyncSearch ignores a stale response', async () => {
  vi.useFakeTimers();
  const resolvers: Record<string, (v: string[]) => void> = {};
  const { result } = renderHook(() => useAsyncSearch<string>(k => new Promise(r => (resolvers[k] = r)), { debounce: 1 }));
  act(() => result.current.onSearch('a'));
  act(() => { vi.advanceTimersByTime(2); });
  act(() => result.current.onSearch('b'));
  act(() => { vi.advanceTimersByTime(2); });
  await act(async () => { resolvers.b(['B']); });
  await act(async () => { resolvers.a(['A']); });
  expect(result.current.items).toEqual(['B']);
  vi.useRealTimers();
});

test('wheel picker clamps the day when the month changes', () => {
  const onChange = vi.fn();
  render(<WheelDatePicker inline defaultValue={new Date(2026, 0, 31)} onChange={onChange} />);
  fireEvent.keyDown(screen.getByRole('spinbutton', { name: 'Month' }), { key: 'ArrowDown' });
  const d: Date = onChange.mock.lastCall![0];
  expect([d.getMonth(), d.getDate()]).toEqual([1, 28]);
});
test('wheel picker applies on OK only and stays inside its limits', () => {
  const onChange = vi.fn();
  render(<WheelDatePicker defaultValue={new Date(2026, 5, 15)} maxDate={new Date(2026, 5, 16)} onChange={onChange} />);
  open();
  fireEvent.keyDown(screen.getByRole('spinbutton', { name: 'Year' }), { key: 'End' });
  fireEvent.keyDown(screen.getByRole('spinbutton', { name: 'Day' }), { key: 'End' });
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'OK' }));
  expect(onChange.mock.lastCall![0].getDate()).toBe(16);
});
