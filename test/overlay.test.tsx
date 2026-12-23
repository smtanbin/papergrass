import { render, screen, fireEvent, act } from '@testing-library/react';
import { Modal, Whisper, Tooltip, Button, Dropdown, Tabs, Pagination, Nav, Splitter, CommandPalette, Steps, useDialog } from 'papergrass';
import { position } from '../src/internal/popup';
import { pageWindow } from '../src/Navigation';

test('modal closes on Escape and restores focus', () => {
  const onClose = vi.fn();
  const ui = (open: boolean) => <><button>opener</button><Modal open={open} onClose={onClose}><Modal.Header><Modal.Title>Hi</Modal.Title></Modal.Header></Modal></>;
  const view = render(ui(false));
  screen.getByText('opener').focus();
  view.rerender(ui(true));
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Hi');
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
  view.rerender(ui(false));
  expect(document.activeElement).toBe(screen.getByText('opener'));
  expect(document.body.style.overflow).toBe('');
});
test('static backdrop does not close', () => {
  const onClose = vi.fn();
  render(<Modal open backdrop="static" onClose={onClose}>x</Modal>);
  fireEvent.mouseDown(document.querySelector('.pg-modal-pane')!);
  expect(onClose).not.toHaveBeenCalled();
});
test('click whisper toggles and closes on outside click', () => {
  render(<><Whisper trigger="click" speaker={<Tooltip>tip</Tooltip>}><Button>t</Button></Whisper><p>outside</p></>);
  fireEvent.click(screen.getByRole('button'));
  expect(screen.getByRole('tooltip')).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByText('outside'));
  expect(screen.queryByRole('tooltip')).toBeNull();
});
test('dropdown selects an item and closes', () => {
  const onSelect = vi.fn();
  render(<Dropdown title="File" onSelect={onSelect}><Dropdown.Item eventKey="new">New</Dropdown.Item></Dropdown>);
  fireEvent.click(screen.getByRole('button', { name: 'File' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'New' }));
  expect(onSelect.mock.calls[0][0]).toBe('new');
  expect(screen.queryByRole('menu')).toBeNull();
});
test('popup flips when there is no room below', () => {
  const anchor = { top: 580, bottom: 600, left: 10, right: 60, width: 50, height: 20 } as DOMRect;
  expect(position(anchor, { width: 100, height: 200 }, 'bottomStart', { width: 800, height: 600 }).side).toBe('top');
});
test('tabs move with arrow keys', () => {
  render(<Tabs><Tabs.Tab eventKey="a" title="A">one</Tabs.Tab><Tabs.Tab eventKey="b" title="B">two</Tabs.Tab></Tabs>);
  screen.getByRole('tab', { name: 'A' }).focus();
  fireEvent.keyDown(screen.getByRole('tab', { name: 'A' }), { key: 'ArrowRight' });
  expect(screen.getByRole('tabpanel')).toHaveTextContent('two');
});
test('pagination window and controlled page', () => {
  expect(pageWindow(1, 10, 5)).toEqual([1, 2, 3, 4, 5]);
  expect(pageWindow(10, 10, 5)).toEqual([6, 7, 8, 9, 10]);
  const onChange = vi.fn();
  render(<Pagination total={90} limit={30} activePage={1} onChangePage={onChange} next />);
  fireEvent.click(screen.getByLabelText('Next'));
  expect(onChange).toHaveBeenCalledWith(2);
  expect(screen.getByLabelText('1')).toHaveAttribute('aria-current', 'page');
});
test('nav tracks the active item', () => {
  render(<Nav defaultActiveKey="a"><Nav.Item eventKey="a">A</Nav.Item><Nav.Item eventKey="b">B</Nav.Item></Nav>);
  fireEvent.click(screen.getByText('B'));
  expect(screen.getByText('B')).toHaveAttribute('aria-current', 'page');
});
test('splitter respects minSize from the keyboard', () => {
  const onResize = vi.fn();
  render(<Splitter keyboardStep={60} onResize={onResize}><Splitter.Panel minSize={20}>a</Splitter.Panel><Splitter.Panel>b</Splitter.Panel></Splitter>);
  fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowLeft' });
  expect(onResize).toHaveBeenCalledWith([20, 80]);
});
test('command palette filters and runs', () => {
  const onSelect = vi.fn();
  render(<CommandPalette defaultOpen onSelect={onSelect} data={[{ value: '1', label: 'Open file' }, { value: '2', label: 'Save' }]} />);
  const input = screen.getByRole('combobox');
  fireEvent.change(input, { target: { value: 'sav' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSelect.mock.calls[0][0]).toBe('2');
});
test('steps derive status from current', () => {
  render(<Steps current={1}><Steps.Item title="a" /><Steps.Item title="b" /></Steps>);
  expect(screen.getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'step');
});
test('useDialog confirm resolves true on OK', async () => {
  let ask!: () => Promise<boolean>;
  function Host() { const d = useDialog(); ask = () => d.confirm('sure?'); return null; }
  render(<Host />);
  let result!: Promise<boolean>;
  await act(async () => { result = ask(); await new Promise(r => setTimeout(r, 20)); });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'OK' })); });
  await expect(result).resolves.toBe(true);
});
