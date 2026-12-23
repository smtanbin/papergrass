import { TagInput } from 'papergrass';

export default function Demo() {
  return (
    <TagInput defaultValue={['paper']} trigger={['Enter', 'Comma']} aria-label="Tags" style={{ width: 120 }} />
  );
}
