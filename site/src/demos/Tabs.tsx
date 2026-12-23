import { Tabs } from 'papergrass';

export default function Demo() {
  return (
    <Tabs defaultActiveKey="1"><Tabs.Tab eventKey="1" title="Write">Write here.</Tabs.Tab><Tabs.Tab eventKey="2" title="Preview">Preview here.</Tabs.Tab></Tabs>
  );
}
