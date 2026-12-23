import { RadioTile, RadioTileGroup } from 'papergrass';

export default function Demo() {
  return (
    <RadioTileGroup defaultValue="paper" inline>
      <RadioTile value="paper" label="Paper">Matte sheets</RadioTile><RadioTile value="glass" label="Glass">Frosted panes</RadioTile>
    </RadioTileGroup>
  );
}
