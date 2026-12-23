import { Splitter } from 'papergrass';

export default function Demo() {
  return (
    <div style={{ height: 160, border: '1px solid var(--pg-line)' }}>
      <Splitter>
        <Splitter.Panel minSize={20} style={{ padding: 12 }}>Left</Splitter.Panel>
        <Splitter.Panel style={{ padding: 12 }}>Right</Splitter.Panel>
      </Splitter>
    </div>
  );
}
