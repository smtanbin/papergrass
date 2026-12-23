import * as React from 'react';
import { Nav, Sidenav, Toggle } from 'papergrass';

export default function Demo() {
  const [open, setOpen] = React.useState(true);
  return (
    <>
      <Toggle checked={open} onChange={setOpen} label="Expanded" />
      <Sidenav expanded={open} defaultOpenKeys={['g']} defaultActiveKey="1">
        <Sidenav.Body>
          <Nav vertical>
            <Nav.Item eventKey="1" icon={<span>⌂</span>}>Dashboard</Nav.Item>
            <Sidenav.Menu eventKey="g" title="Settings" icon={<span>⚙</span>}>
              <Nav.Item eventKey="2">Profile</Nav.Item>
            </Sidenav.Menu>
          </Nav>
        </Sidenav.Body>
      </Sidenav>
    </>
  );
}
