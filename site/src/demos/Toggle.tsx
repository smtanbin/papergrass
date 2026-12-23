import { HStack, Toggle } from 'papergrass';

export default function Demo() {
  return (
    <HStack spacing={20}><Toggle label="Notify" defaultChecked /><Toggle size="lg" checkedChildren="ON" unCheckedChildren="OFF" /><Toggle loading /></HStack>
  );
}
