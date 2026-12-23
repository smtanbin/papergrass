import { Textarea } from 'papergrass';

export default function Demo() {
  return (
    <Textarea autosize minRows={2} maxRows={6} placeholder="Grows as you type" />
  );
}
