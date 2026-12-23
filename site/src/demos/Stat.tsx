import { Stat, StatGroup } from 'papergrass';

export default function Demo() {
  return (
    <StatGroup>
      <Stat bordered><Stat.Label>Readers</Stat.Label><Stat.Value value={12840} /><Stat.Trend>12%</Stat.Trend></Stat>
      <Stat bordered><Stat.Label>Returns</Stat.Label><Stat.Value value={32} /><Stat.Trend indicator="down">4%</Stat.Trend></Stat>
    </StatGroup>
  );
}
