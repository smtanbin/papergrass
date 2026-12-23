import * as React from 'react';
import { Button, Drawer } from 'papergrass';

export default function Demo() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open drawer</Button>
      <Drawer open={open} onClose={() => setOpen(false)} size="xs">
        <Drawer.Header><Drawer.Title>Filters</Drawer.Title></Drawer.Header>
        <Drawer.Body>Frosted glass over the page.</Drawer.Body>
      </Drawer>
    </>
  );
}
