import { Avatar, Badge, Button, HStack } from 'papergrass';

export default function Demo() {
  return (
    <HStack spacing={32}><Badge content={5}><Button>Inbox</Button></Badge><Badge content={120}><Button>Alerts</Button></Badge><Badge><Avatar /></Badge></HStack>
  );
}
