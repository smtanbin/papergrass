import { Button, EmptyState } from 'papergrass';

export default function Demo() {
  return (
    <EmptyState title="No documents" description="Create one to get started."><Button appearance="primary">New document</Button></EmptyState>
  );
}
