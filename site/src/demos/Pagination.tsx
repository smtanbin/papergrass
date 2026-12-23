import * as React from 'react';
import { Pagination } from 'papergrass';

export default function Demo() {
  const [page, setPage] = React.useState(1);
  return (
    <Pagination total={400} limit={20} activePage={page} onChangePage={setPage} maxButtons={5} prev next first last ellipsis boundaryLinks size="sm" />
  );
}
