import { Container, Content, Footer, Header, Sidebar } from 'papergrass';

export default function Demo() {
  return (
    <Container style={{ border: '1px solid var(--pg-line)', height: 220 }}>
      <Sidebar width={140} collapsible>Sidebar</Sidebar>
      <Container>
        <Header style={{ padding: 8 }}>Header</Header>
        <Content style={{ padding: 8 }}>Content</Content>
        <Footer style={{ padding: 8 }}>Footer</Footer>
      </Container>
    </Container>
  );
}
