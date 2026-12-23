import { DateInput } from 'papergrass';

export default function Demo() {
  return (
    <div style={{ maxWidth: 220 }}><DateInput aria-label="Date" format="dd/MM/yyyy" defaultValue={new Date()} /></div>
  );
}
