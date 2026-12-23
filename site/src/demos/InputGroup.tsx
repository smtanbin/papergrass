import { Input, InputGroup, VStack } from 'papergrass';

export default function Demo() {
  return (
    <VStack alignItems="stretch" style={{ maxWidth: 320 }}>
      <InputGroup><InputGroup.Addon>https://</InputGroup.Addon><Input aria-label="Site" /></InputGroup>
      <InputGroup inside><Input aria-label="Search" placeholder="Search" /><InputGroup.Button appearance="subtle">Go</InputGroup.Button></InputGroup>
    </VStack>
  );
}
