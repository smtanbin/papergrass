import { Divider, HStack, Item, Stack, Tag, VStack } from 'papergrass';

export default function Demo() {
  return (
    <VStack spacing={12}>
      <HStack spacing={12} divider={<Divider vertical />}><span>One</span><span>Two</span><span>Three</span></HStack>
      <Stack wrap spacing={8}>{[1, 2, 3, 4].map(i => <Tag key={i}>Item {i}</Tag>)}</Stack>
    </VStack>
  );
}
