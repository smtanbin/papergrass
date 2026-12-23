import * as React from 'react';
import { List } from 'papergrass';

export default function Demo() {
  const [items, setItems] = React.useState(['Draft', 'Review', 'Publish']);
  return (
    <List bordered hover sortable onSort={({ oldIndex, newIndex }) => setItems(items => {
      const next = [...items]; next.splice(newIndex, 0, ...next.splice(oldIndex, 1)); return next;
    })}>
      {items.map((t, i) => <List.Item key={t} index={i}>{t}</List.Item>)}
    </List>
  );
}
