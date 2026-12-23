import { Button, VisuallyHidden } from 'papergrass';

export default function Demo() {
  return (
    <Button><span aria-hidden>×</span><VisuallyHidden>Close</VisuallyHidden></Button>
  );
}
