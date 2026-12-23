import { InputPicker } from 'papergrass';

export default function Demo() {
  const data = ['Apple', 'Banana', 'Cherry', 'Mango'].map(f => ({ label: f, value: f }));
  return (
    <InputPicker data={data} creatable />
  );
}
