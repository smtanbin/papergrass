import { ButtonToolbar, IconButton } from 'papergrass';

export default function Demo() {
  return (
    <ButtonToolbar>
      <IconButton icon={<span aria-hidden>★</span>} aria-label="Favourite" />
      <IconButton circle appearance="primary" icon={<span aria-hidden>+</span>} aria-label="Add" />
      <IconButton icon={<span aria-hidden>✎</span>}>Edit</IconButton>
    </ButtonToolbar>
  );
}
