import * as React from 'react';
import { Animation, Button, Panel, Tag, Toggle } from 'papergrass';

export default function Demo() {
  const [show, setShow] = React.useState(true);
  return (
    <>
      <Button onClick={() => setShow(!show)}>Toggle</Button>
      <Animation.Collapse in={show}><div><Panel bordered>Collapses</Panel></div></Animation.Collapse>
      <Animation.Bounce in={show}><div><Tag color="green">Bounces</Tag></div></Animation.Bounce>
    </>
  );
}
