import { Dropdown, Message, toaster } from 'papergrass';

export default function Demo() {
  return (
    <Dropdown title="File" onSelect={key => toaster.push(<Message>{String(key)}</Message>)}>
      <Dropdown.Item eventKey="New">New</Dropdown.Item>
      <Dropdown.Item eventKey="Open" shortcut="⌘O">Open</Dropdown.Item>
      <Dropdown.Separator />
      <Dropdown.Menu title="Export"><Dropdown.Item eventKey="PDF">PDF</Dropdown.Item></Dropdown.Menu>
    </Dropdown>
  );
}
