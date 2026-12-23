import { HStack, Loader } from 'papergrass';

export default function Demo() {
  return (
    <HStack spacing={24}><Loader /><Loader size="md" content="Loading pages" /></HStack>
  );
}
