import { CheckTree } from 'papergrass';

export default function Demo() {
  const data = [
    { label: 'Fruit', value: 'fruit', children: [{ label: 'Apple', value: 'apple' }, { label: 'Mango', value: 'mango' }] },
    { label: 'Paper', value: 'paper', children: [{ label: 'Cotton', value: 'cotton' }, { label: 'Kraft', value: 'kraft' }] },
  ];
  return (
    <CheckTree data={data} defaultExpandAll defaultValue={['apple']} aria-label="Stationery" />
  );
}
