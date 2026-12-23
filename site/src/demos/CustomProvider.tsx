import { Button, CustomProvider } from 'papergrass';

export default function Demo() {
  return (
    <CustomProvider components={{ Button: { defaultProps: { size: 'sm', appearance: 'ghost' } } }}><Button>Small ghost by default</Button></CustomProvider>
  );
}
