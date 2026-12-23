import { Dropdown, Nav, VStack } from 'papergrass';

export default function Demo() {
  return (
    <VStack alignItems="stretch">
      {(['tabs', 'subtle', 'pills'] as const).map(a => <Nav key={a} appearance={a} defaultActiveKey="home"><Nav.Item eventKey="home">Home</Nav.Item><Nav.Item eventKey="docs">Docs</Nav.Item><Nav.Menu title="More"><Dropdown.Item eventKey="about">About</Dropdown.Item></Nav.Menu></Nav>)}
    </VStack>
  );
}
