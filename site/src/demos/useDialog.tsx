import { Button, Message, toaster, useDialog } from 'papergrass';

export default function Demo() {
  const dialog = useDialog();
  return (
    <Button onClick={async () => { if (await dialog.confirm('Delete this page?', { severity: 'error' })) toaster.push(<Message type="success">Deleted</Message>); }}>Confirm</Button>
  );
}
