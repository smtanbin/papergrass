import { CheckPicker } from 'papergrass';

export default function Demo() {
  const data = ['Apple', 'Banana', 'Cherry', 'Mango'].map(f => ({ label: f, value: f }));
  return (
    <CheckPicker data={data} sticky style={{ width: 260 }} />
  );
}
