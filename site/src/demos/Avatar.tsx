import { Avatar, AvatarGroup, HStack } from 'papergrass';

export default function Demo() {
  return (
    <HStack spacing={16}>
      <Avatar circle>AM</Avatar><Avatar color="violet">RK</Avatar><Avatar size="lg" />
      <AvatarGroup stack><Avatar circle color="blue">A</Avatar><Avatar circle color="orange">B</Avatar><Avatar circle>+3</Avatar></AvatarGroup>
    </HStack>
  );
}
