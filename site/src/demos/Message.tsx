import { Message, VStack } from 'papergrass';

export default function Demo() {
  return (
    <VStack alignItems="stretch">
      <Message showIcon type="info">A new version is available.</Message>
      <Message showIcon type="success" closable>Saved.</Message>
      <Message showIcon type="error" header="Upload failed">Try again.</Message>
    </VStack>
  );
}
