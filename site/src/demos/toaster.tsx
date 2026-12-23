import { Button, Message, toaster } from 'papergrass';

export default function Demo() {
  return (
    <Button onClick={() => toaster.push(<Message type="success" showIcon>Done</Message>, { placement: 'bottomEnd' })}>Push</Button>
  );
}
