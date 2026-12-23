import { TagPicker } from 'papergrass';

export default function Demo() {
  const data = ['Apple', 'Banana', 'Cherry', 'Mango'].map(f => ({ label: f, value: f }));
  return (
    <TagPicker data={data} style={{ width: 320 }} />
  );
}
