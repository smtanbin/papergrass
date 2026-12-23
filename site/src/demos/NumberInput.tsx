import { NumberInput } from 'papergrass';

export default function Demo() {
  return (
    <div style={{ maxWidth: 200 }}><NumberInput defaultValue={5} min={0} max={10} prefix="৳" aria-label="Amount" /></div>
  );
}
