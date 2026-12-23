import { Input, VStack } from 'papergrass';

export default function Demo() {
  return (
    <VStack><Input placeholder="Default" /><Input size="lg" placeholder="Large" /><Input disabled placeholder="Disabled" /></VStack>
  );
}
