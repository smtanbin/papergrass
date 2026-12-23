import { Box } from 'papergrass';

export default function Demo() {
  return (
    <Box p={16} bd="1px dashed var(--pg-line-strong)" rounded={12} maxw={320}>Padding, border and radius from props.</Box>
  );
}
