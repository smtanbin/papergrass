import { MaskedInput } from 'papergrass';

export default function Demo() {
  return (
    <div style={{ maxWidth: 220 }}><MaskedInput aria-label="Phone" mask={['(', /\d/, /\d/, /\d/, ')', ' ', /\d/, /\d/, /\d/]} /></div>
  );
}
