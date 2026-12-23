import { VStack, WheelDatePicker } from 'papergrass';

export default function Demo() {
  return (
    <VStack spacing={16}>
      <WheelDatePicker inline aria-label="Birthday" defaultValue={new Date()} />
      <WheelDatePicker style={{ width: 260 }} />
      <WheelDatePicker format="hh mm a" minuteStep={5} style={{ width: 260 }} />
    </VStack>
  );
}
