import { HStack, Link } from 'papergrass';

export default function Demo() {
  return (
    <HStack spacing={20}><Link href="#/Link">Internal</Link><Link href="https://rsuitejs.com/" external showAnchorIcon>RSuite</Link><Link disabled>Disabled</Link></HStack>
  );
}
