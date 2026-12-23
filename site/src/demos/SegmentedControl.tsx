import { Grid, List, SegmentedControl, VStack } from 'papergrass';

export default function Demo() {
  return (
    <VStack><SegmentedControl data={['List', 'Grid', 'Board']} /><SegmentedControl indicator="underline" data={['All', 'Mine']} /></VStack>
  );
}
