import { Tree } from 'papergrass';

export default function Demo() {
  const data = [
    { label: 'Fruit', value: 'fruit', children: [{ label: 'Apple', value: 'apple' }, { label: 'Mango', value: 'mango' }] },
    { label: 'Paper', value: 'paper', children: [{ label: 'Cotton', value: 'cotton' }, { label: 'Kraft', value: 'kraft' }] },
  ];
  return (
    <Tree data={data} defaultExpandAll aria-label="Stationery" />
  );
}
