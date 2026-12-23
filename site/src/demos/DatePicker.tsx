import { DatePicker, VStack } from 'papergrass';

export default function Demo() {
  return (
    <VStack>
      <DatePicker ranges={[{ label: 'Today', value: new Date() }]} />
      <DatePicker format="yyyy-MM-dd HH:mm" />
      <DatePicker format="MMM yyyy" oneTap />
    </VStack>
  );
}
