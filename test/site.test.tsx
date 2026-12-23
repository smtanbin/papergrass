import { render, screen, fireEvent } from '@testing-library/react';
import { Sidebar } from '../site/src/Sidebar';

const pages = [{ group: 'General', name: 'Button' }, { group: 'Date and time', name: 'DatePicker' }, { group: 'Date and time', name: 'TimePicker' }];
const scroll = vi.fn();
beforeEach(() => { Element.prototype.scrollIntoView = scroll; scroll.mockClear(); document.body.style.overflow = ''; });
const view = (current = 'Button', open = false, onClose = () => {}) => <Sidebar pages={pages} current={current} open={open} onClose={onClose} />;
const link = (name: string) => screen.queryByRole('link', { name });
const group = (name: string) => screen.getByRole('button', { name: new RegExp(name) });

test('marks and scrolls to the current page', () => {
  render(view('TimePicker'));
  expect(link('TimePicker')).toHaveAttribute('aria-current', 'page');
  expect(scroll).toHaveBeenCalled();
});
test('groups collapse, and reopen for a new current page', () => {
  const { rerender } = render(view());
  fireEvent.click(group('Date and time'));
  expect(group('Date and time')).toHaveAttribute('aria-expanded', 'false');
  expect(link('DatePicker')).toBeNull();
  rerender(view('DatePicker'));
  expect(link('DatePicker')).not.toBeNull();
});
test('filtering searches collapsed groups and restores them afterwards', () => {
  render(view());
  fireEvent.click(group('Date and time'));
  const box = screen.getByRole('searchbox');
  fireEvent.change(box, { target: { value: '  DATE ' } });
  expect(link('DatePicker')).not.toBeNull();
  fireEvent.change(box, { target: { value: '' } });
  expect(link('DatePicker')).toBeNull();
  fireEvent.change(box, { target: { value: 'zzz' } });
  expect(screen.getByText('No components match')).toBeInTheDocument();
});
test('an unknown page marks nothing', () => {
  render(view('Nope'));
  expect(document.querySelector('[aria-current]')).toBeNull();
});
test('the open menu locks scrolling and closes on Escape', () => {
  const onClose = vi.fn();
  const { rerender } = render(view('Button', true, onClose));
  expect(document.body.style.overflow).toBe('hidden');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(onClose).toHaveBeenCalled();
  rerender(view('Button', false, onClose));
  expect(document.body.style.overflow).toBe('');
});
