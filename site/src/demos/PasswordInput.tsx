import * as React from 'react';
import { PasswordInput, PasswordStrengthMeter } from 'papergrass';

export default function Demo() {
  const [value, setValue] = React.useState('paper');
  return (
    <div style={{ maxWidth: 280 }}>
      <PasswordInput aria-label="Password" value={value} onChange={setValue} />
      <PasswordStrengthMeter level={Math.min(4, Math.floor(value.length / 3))} label="Strength" />
    </div>
  );
}
