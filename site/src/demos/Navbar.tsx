import { Drawer, Nav, Navbar } from 'papergrass';

export default function Demo() {
  return (
    <Navbar>
      <Navbar.Brand href="#/Navbar">papergrass</Navbar.Brand>
      <Navbar.Content><Nav><Nav.Item>Docs</Nav.Item><Nav.Item>Blog</Nav.Item></Nav></Navbar.Content>
      <Navbar.Toggle />
      <Navbar.Drawer><Drawer.Body><Nav vertical><Nav.Item>Docs</Nav.Item></Nav></Drawer.Body></Navbar.Drawer>
    </Navbar>
  );
}
