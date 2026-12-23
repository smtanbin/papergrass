import * as React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Form, Schema, Checkbox, CheckboxGroup, NumberInput, PinInput, MaskedInput, Slider, RangeSlider, Rate, Toggle, RadioGroup, Radio, type FormHandle, InlineEdit } from 'papergrass';

const model = Schema.Model({ email: Schema.Types.StringType().isRequired('need email').isEmail('bad email') });

test('form validates on change and blocks an invalid submit', () => {
  const onSubmit = vi.fn();
  const { container } = render(
    <Form model={model} onSubmit={onSubmit}>
      <Form.Group controlId="email"><Form.Label>Email</Form.Label><Form.Control name="email" /></Form.Group>
    </Form>,
  );
  fireEvent.submit(container.querySelector('form')!);
  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toHaveTextContent('need email');
  const input = screen.getByLabelText('Email');
  fireEvent.change(input, { target: { value: 'x' } });
  expect(screen.getByRole('alert')).toHaveTextContent('bad email');
  fireEvent.change(input, { target: { value: 'a@b.co' } });
  fireEvent.submit(container.querySelector('form')!);
  expect(onSubmit.mock.calls[0][0]).toEqual({ email: 'a@b.co' });
});
test('controlled form value wins and ref.check reports errors', () => {
  const ref = React.createRef<FormHandle>();
  const onChange = vi.fn();
  render(<Form ref={ref} model={model} formValue={{ email: '' }} onChange={onChange}><Form.Control name="email" aria-label="e" /></Form>);
  fireEvent.change(screen.getByLabelText('e'), { target: { value: 'q' } });
  expect(onChange.mock.calls[0][0]).toEqual({ email: 'q' });
  expect(screen.getByLabelText('e')).toHaveValue('');
  let ok = true;
  act(() => { ok = ref.current!.check(); });
  expect(ok).toBe(false);
});
test('disabled and readOnly controls do not emit changes', () => {
  const onChange = vi.fn();
  render(<><Checkbox readOnly onChange={onChange}>a</Checkbox><Toggle readOnly onChange={onChange} label="t" />
    <Slider disabled onChange={onChange} /><Rate readOnly onChange={onChange} /><NumberInput readOnly onChange={onChange} aria-label="n" /></>);
  fireEvent.click(screen.getByLabelText('a'));
  fireEvent.click(screen.getByRole('switch'));
  fireEvent.keyDown(screen.getByRole('slider', { name: 'Value' }), { key: 'ArrowRight' });
  fireEvent.keyDown(screen.getByRole('slider', { name: 'Rating' }), { key: 'ArrowRight' });
  fireEvent.keyDown(screen.getByLabelText('n'), { key: 'ArrowUp' });
  expect(onChange).not.toHaveBeenCalled();
});
test('checkbox group and radio group report values', () => {
  const check = vi.fn(), radio = vi.fn();
  render(<><CheckboxGroup onChange={check}><Checkbox value="a">A</Checkbox><Checkbox value="b">B</Checkbox></CheckboxGroup>
    <RadioGroup onChange={radio}><Radio value="x">X</Radio></RadioGroup></>);
  fireEvent.click(screen.getByLabelText('A'));
  fireEvent.click(screen.getByLabelText('B'));
  fireEvent.click(screen.getByLabelText('X'));
  expect(check.mock.lastCall![0]).toEqual(['a', 'b']);
  expect(radio.mock.lastCall![0]).toBe('x');
});
test('number input steps without float drift and clamps', () => {
  const onChange = vi.fn();
  render(<NumberInput defaultValue={0.2} step={0.1} max={0.3} onChange={onChange} aria-label="n" />);
  fireEvent.keyDown(screen.getByLabelText('n'), { key: 'ArrowUp' });
  expect(onChange).toHaveBeenLastCalledWith(0.3, expect.anything());
  fireEvent.keyDown(screen.getByLabelText('n'), { key: 'ArrowUp' });
  expect(onChange).toHaveBeenCalledTimes(1);
});
test('pin input accepts a paste and completes', () => {
  const onComplete = vi.fn();
  render(<PinInput onComplete={onComplete} />);
  fireEvent.paste(screen.getByLabelText('Character 1 of 4'), { clipboardData: { getData: () => '12a34' } });
  expect(onComplete).toHaveBeenCalledWith('1234');
});
test('masked input inserts literals', () => {
  const onChange = vi.fn();
  render(<MaskedInput mask={[/\d/, /\d/, '/', /\d/, /\d/]} onChange={onChange} aria-label="m" />);
  fireEvent.change(screen.getByLabelText('m'), { target: { value: '12x34' } });
  expect(onChange.mock.lastCall![0]).toBe('12/34');
});
test('range slider handles cannot cross', () => {
  const onChange = vi.fn();
  render(<RangeSlider defaultValue={[50, 50]} onChange={onChange} />);
  fireEvent.keyDown(screen.getByRole('slider', { name: 'Minimum' }), { key: 'ArrowRight' });
  expect(onChange.mock.lastCall![0]).toEqual([50, 50]);
});

test('inline edit saves on Enter and cancels on Escape', () => {
  const onChange = vi.fn();
  render(<InlineEdit defaultValue="old" onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'old' }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'skip' } });
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'old' }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'new' } });
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
  expect(onChange.mock.lastCall![0]).toBe('new');
  expect(screen.getByRole('button', { name: 'new' })).toBeInTheDocument();
});
