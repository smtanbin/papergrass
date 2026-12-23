import { SelectPicker } from 'papergrass';

export default function Demo() {
  const data = ['Apple', 'Banana', 'Cherry', 'Mango'].map(f => ({ label: f, value: f }));
  return (
    <SelectPicker data={data} placeholder="Pick a fruit" />
  );
}
