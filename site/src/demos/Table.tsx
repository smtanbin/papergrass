import * as React from 'react';
import { Table } from 'papergrass';

export default function Demo() {
  const people = [
    { id: 1, name: 'Amina', role: 'Editor', score: 92 },
    { id: 2, name: 'Rahim', role: 'Author', score: 78 },
    { id: 3, name: 'Lina', role: 'Reviewer', score: 85 },
  ];
  const [sort, setSort] = React.useState<{ column?: string; type?: 'asc' | 'desc' }>({});
  const data = [...people].sort((a: any, b: any) => !sort.column ? 0 : (a[sort.column] > b[sort.column] ? 1 : -1) * (sort.type === 'desc' ? -1 : 1));
  return (
    <Table data={data} autoHeight bordered sortColumn={sort.column} sortType={sort.type} onSortColumn={(column, type) => setSort({ column, type })}>
      <Table.Column width={70} align="center"><Table.HeaderCell>Id</Table.HeaderCell><Table.Cell dataKey="id" /></Table.Column>
      <Table.Column flexGrow={1} sortable><Table.HeaderCell>Name</Table.HeaderCell><Table.Cell dataKey="name" /></Table.Column>
      <Table.Column flexGrow={1}><Table.HeaderCell>Role</Table.HeaderCell><Table.Cell dataKey="role" /></Table.Column>
      <Table.Column width={90} sortable><Table.HeaderCell>Score</Table.HeaderCell><Table.Cell dataKey="score" /></Table.Column>
    </Table>
  );
}
