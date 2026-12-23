import { Text } from 'papergrass';

export default function Demo() {
  return (
    <div><Text size="xl" weight="bold">Extra large</Text><Text muted>Muted text</Text><Text color="green">Green text</Text>
    <Text maxLines={1} style={{ maxWidth: 260 }}>A long sentence that is clamped to a single line of text.</Text></div>
  );
}
