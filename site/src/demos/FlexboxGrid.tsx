import { FlexboxGrid, Panel } from 'papergrass';

export default function Demo() {
  return (
    <FlexboxGrid justify="space-between" align="middle">
      <FlexboxGrid.Item colspan={6}><Panel bordered>6</Panel></FlexboxGrid.Item>
      <FlexboxGrid.Item colspan={6}><Panel bordered>6</Panel></FlexboxGrid.Item>
    </FlexboxGrid>
  );
}
