import { Panel, PanelGroup } from 'papergrass';

export default function Demo() {
  return (
    <PanelGroup bordered>
      <Panel header="Collapsible" collapsible defaultExpanded>Panel body</Panel>
      <Panel header="Another" collapsible>More content</Panel>
    </PanelGroup>
  );
}
