import { Button, ButtonToolbar, Message, Notification, toaster } from 'papergrass';

export default function Demo() {
  return (
    <ButtonToolbar>
      <Button onClick={() => toaster.push(<Notification type="success" header="Published" closable>Your page is live.</Notification>, { placement: 'topEnd' })}>Notify</Button>
      <Button onClick={() => toaster.push(<Message type="info">Copied</Message>)}>Toast a message</Button>
    </ButtonToolbar>
  );
}
