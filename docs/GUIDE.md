# papergrass guide

Setup is in the [README](../README.md). Every component, with a live example and
its props, is listed in [COMPONENTS.md](COMPONENTS.md).

## Theme, direction and defaults

Wrap the app once in `CustomProvider`.

```tsx
import { Button, CustomProvider } from 'papergrass';

export default function App() {
  return (
    <CustomProvider theme="dark" components={{ Button: { defaultProps: { size: 'sm' } } }}>
      <Button appearance="primary">Small by default</Button>
    </CustomProvider>
  );
}
```

- `theme`: `light`, `dark` or `high-contrast`.
- `rtl`: right-to-left layout.
- `locale`: replace any of the English texts.
- `disableRipple`: turns off the click ripple.

## Paper look

`paper` gives a component the texture and shadows of cut card. It is on by
default for `Toggle`, `Checkbox`, `Radio`, `SegmentedControl`, `Tabs`, and
white and coloured buttons. It is off, and can be turned on, for `Card`, `Panel`,
`Tag` and `Input`.

```tsx
import { Button, Card, Toggle } from 'papergrass';

export default function Paper() {
  return (
    <Card paper>
      <Card.Body><Toggle paper={false} /></Card.Body>
      <Card.Footer><Button appearance="primary">Save</Button></Card.Footer>
    </Card>
  );
}
```

## What a fold means

A folded corner is a signal: this can be clicked, or it wants your attention.

- Buttons, `RadioTile`, collapsible `Panel`, and a `Card` that is a link, a button
  or has `shaded="hover"` fold under the pointer or keyboard focus.
- Notifications and dialogs are always folded.
- Plain cards, panels, stats and popovers stay flat.

Whatever folds on hover also lifts: a shadow appears under its bottom right corner on
hover, focus or press. At rest it lies flat.

## Changing the look

Colours, sizes and shadows are CSS variables. Override them after importing the
stylesheet:

```css
:root {
  --pg-primary: #0b6e4f;
  --pg-fold: 0px;     /* no folded corner on boxes and dialogs */
  --pg-btn-fold: 0px; /* no folded corner when a button is hovered */
  --pg-grain: none;   /* no paper fibre */
}
```

The full list is in [`src/styles/tokens.css`](../src/styles/tokens.css).

## Forms and validation

Describe the fields with `Schema`, then give the model to `Form`. Submitting
checks every field and calls `onSubmit` only when all pass.

```tsx
import { Button, Form, Message, NumberInput, Schema, toaster } from 'papergrass';

const { StringType, NumberType } = Schema.Types;
const model = Schema.Model({
  email: StringType().isRequired().isEmail(),
  age: NumberType().min(18),
});

export default function SignUp() {
  return (
    <Form model={model} onSubmit={() => toaster.push(<Message type="success">Saved</Message>)}>
      <Form.Group controlId="email">
        <Form.Label>Email</Form.Label>
        <Form.Control name="email" />
      </Form.Group>
      <Form.Group controlId="age">
        <Form.Label>Age</Form.Label>
        <Form.Control name="age" accepter={NumberInput} />
      </Form.Group>
      <Button appearance="primary" type="submit">Save</Button>
    </Form>
  );
}
```

## Confirmations and messages

```tsx
import { Button, Message, toaster, useDialog } from 'papergrass';

export default function DeleteButton() {
  const dialog = useDialog();
  const remove = async () => {
    if (!(await dialog.confirm('Delete this page?', { severity: 'error' }))) return;
    toaster.push(<Message type="success">Deleted</Message>, { placement: 'bottomEnd' });
  };
  return <Button onClick={remove}>Delete</Button>;
}
```

## DataTable

Pass rows and columns. Search, sorting and pagination work on those rows in the
browser, and the downloads include every row that matches the search.

```tsx
import { DataTable, Tag } from 'papergrass';

const rows = [{ id: 1, name: 'Amina', active: true }];

export default function People() {
  return (
    <DataTable data={rows} pageSize={20} fileName="people" title="People" columns={[
      { key: 'name', title: 'Name' },
      {
        key: 'active',
        title: 'Status',
        // `value` is what gets sorted, searched and downloaded; `render` is what shows.
        value: row => (row.active ? 'Active' : 'Away'),
        render: (_, row) => <Tag>{row.active ? 'Active' : 'Away'}</Tag>,
      },
    ]} />
  );
}
```

- A column of buttons: set `sortable`, `searchable` and `exportable` to `false`.
- One download type: `downloads={['csv']}`. None: `downloads={false}`.
- PDF cells that do not fit are shortened with `...`. Text outside the Latin
  alphabet is drawn as an image and cannot be selected.

## Dates and times

`DatePicker` shows a calendar. `WheelDatePicker` shows spinning wheels, as on a
phone; `format` decides which wheels appear.

```tsx
import { DatePicker, VStack, WheelDatePicker } from 'papergrass';

export default function When() {
  return (
    <VStack spacing={12}>
      <DatePicker format="yyyy-MM-dd" />
      <WheelDatePicker format="MMM dd yyyy" />
      <WheelDatePicker format="hh mm a" minuteStep={5} />
      <WheelDatePicker inline aria-label="Birthday" />
    </VStack>
  );
}
```

## Adding a component

1. Write it in `src/<Name>/index.tsx` and export it from `src/index.ts`.
2. Give every prop a `/** description */` on its own line. CI fails otherwise
   (`node scripts/api.mjs --blank`).
3. Add a demo in `site/src/demos/<Name>.tsx` and an entry in `site/src/pages.json`.
4. Add a test in `test/`, then run `npm run api` to refresh the generated files.
