import * as React from 'react';
import { Button, Modal } from 'papergrass';

export default function Demo() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button appearance="primary" onClick={() => setOpen(true)}>Open dialog</Button>
      <Modal open={open} onClose={() => setOpen(false)} size="xs">
        <Modal.Header><Modal.Title>Discard draft?</Modal.Title></Modal.Header>
        <Modal.Body>This cannot be undone.</Modal.Body>
        <Modal.Footer><Button onClick={() => setOpen(false)}>Cancel</Button><Button appearance="primary" color="red" onClick={() => setOpen(false)}>Discard</Button></Modal.Footer>
      </Modal>
    </>
  );
}
