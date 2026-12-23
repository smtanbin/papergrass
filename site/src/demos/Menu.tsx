import { Menu } from 'papergrass';

export default function Demo() {
  return (
    <Menu style={{ maxWidth: 220 }} activeKey={2}><Menu.Item eventKey={1}>Copy</Menu.Item><Menu.Item eventKey={2}>Paste</Menu.Item><Menu.Separator /><Menu.Item disabled>Delete</Menu.Item></Menu>
  );
}
