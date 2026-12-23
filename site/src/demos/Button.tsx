import { Button, ButtonToolbar, Link, Toggle } from 'papergrass';

export default function Demo() {
  return (
    <ButtonToolbar>
      <Button appearance="primary">Primary</Button>
      <Button>Default</Button>
      <Button appearance="ghost">Ghost</Button>
      <Button appearance="subtle">Subtle</Button>
      <Button appearance="link">Link</Button>
      <Button appearance="primary" color="red">Delete</Button>
      <Button loading appearance="primary">Saving</Button>
      <Button toggleable>Toggle me</Button>
      <Button disabled>Disabled</Button>
    </ButtonToolbar>
  );
}
