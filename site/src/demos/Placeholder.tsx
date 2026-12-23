import { Placeholder, VStack } from 'papergrass';

export default function Demo() {
  return (
    <VStack spacing={20}><Placeholder.Paragraph active graph="circle" rows={3} style={{ width: 320 }} /><Placeholder.Graph active width={320} height={90} /></VStack>
  );
}
