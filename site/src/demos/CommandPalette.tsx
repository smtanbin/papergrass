import * as React from 'react';
import { Button, CommandPalette, Message, Toggle, toaster } from 'papergrass';

export default function Demo() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open palette</Button>
      <CommandPalette open={open} onOpenChange={setOpen} hotkey="j" onSelect={(_v, item) => toaster.push(<Message>{item.label}</Message>)}
        data={[{ value: 1, label: 'New page', group: 'File' }, { value: 2, label: 'Toggle theme', group: 'View', description: 'Light or dark' }]} />
    </>
  );
}
