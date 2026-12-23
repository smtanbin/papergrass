import { Accordion } from 'papergrass';

export default function Demo() {
  return (
    <Accordion bordered defaultActiveKey={1}>
      <Accordion.Panel eventKey={1} header="Paper">Warm and matte.</Accordion.Panel>
      <Accordion.Panel eventKey={2} header="Glass">Blurred and translucent.</Accordion.Panel>
    </Accordion>
  );
}
