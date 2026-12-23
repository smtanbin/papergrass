import { AutoComplete, Type } from 'papergrass';

export default function Demo() {
  return (
    <div style={{ maxWidth: 280 }}><AutoComplete aria-label="Fruit" data={['Apple', 'Apricot', 'Banana']} placeholder="Type a fruit" /></div>
  );
}
