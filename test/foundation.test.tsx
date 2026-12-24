import { readdirSync, readFileSync } from 'node:fs';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Button, ButtonGroup, Divider, Highlight, CustomProvider, Container, Sidebar } from 'papergrass';

test('disabled button does not fire onClick', () => {
  const onClick = vi.fn();
  render(<Button disabled onClick={onClick}>Save</Button>);
  fireEvent.click(screen.getByRole('button'));
  expect(onClick).not.toHaveBeenCalled();
});
test('a disabled link button does not navigate or fire', () => {
  const onClick = vi.fn();
  render(<Button href="/x" disabled onClick={onClick}>Go</Button>);
  expect(fireEvent.click(screen.getByRole('link'))).toBe(false);
  expect(onClick).not.toHaveBeenCalled();
});
test('toggleable button: controlled active wins', () => {
  const onToggle = vi.fn();
  render(<Button toggleable active={false} onToggle={onToggle}>T</Button>);
  fireEvent.click(screen.getByRole('button'));
  expect(onToggle.mock.calls[0][0]).toBe(true);
  expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
});
test('autoLoading shows busy until the promise settles', async () => {
  let done!: () => void;
  render(<Button autoLoading onClick={() => new Promise<void>(r => (done = r)) as never}>S</Button>);
  fireEvent.click(screen.getByRole('button'));
  expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  await act(async () => done());
  expect(screen.getByRole('button')).not.toHaveAttribute('aria-busy');
});
test('group passes size and disabled down', () => {
  render(<ButtonGroup size="sm" disabled><Button>a</Button></ButtonGroup>);
  expect(screen.getByRole('button')).toHaveClass('pg-size-sm', 'pg-disabled');
});
test('highlight marks matches and tolerates regex characters', () => {
  const { container } = render(<Highlight query="a+b">a+b and aab</Highlight>);
  expect(container.querySelectorAll('mark')).toHaveLength(1);
});
test('theme is applied to the body and container detects sidebar', () => {
  const { container, unmount } = render(<CustomProvider theme="dark"><Container><Sidebar>n</Sidebar></Container><Divider label="x" /></CustomProvider>);
  expect(document.body).toHaveAttribute('data-pg-theme', 'dark');
  expect(container.querySelector('.pg-container')).toHaveClass('pg-container-has-sidebar');
  unmount();
  expect(document.body).not.toHaveAttribute('data-pg-theme');
});

test('no component borrows the class of Box', () => {
  const css = readdirSync('src/styles').map(f => readFileSync(`src/styles/${f}`, 'utf8')).join('');
  expect(css).not.toMatch(/\.pg-box\b/);
});
