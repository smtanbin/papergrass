import { Tag, TagGroup } from 'papergrass';

export default function Demo() {
  return (
    <TagGroup><Tag>Default</Tag><Tag color="green">Green</Tag><Tag color="red" closable>Closable</Tag><Tag size="lg">Large</Tag></TagGroup>
  );
}
