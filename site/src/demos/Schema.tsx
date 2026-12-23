import { Schema } from 'papergrass';

export default function Demo() {
  return (
    <pre>{JSON.stringify(Schema.Model({ email: Schema.Types.StringType().isEmail() }).check({ email: 'nope' }), null, 2)}</pre>
  );
}
