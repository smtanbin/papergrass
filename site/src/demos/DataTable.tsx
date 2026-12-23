import { DataTable, Tag } from 'papergrass';

const people = ['Amina', 'Rahim', 'Lina', 'Karim', 'Nadia', 'Sumon', 'তানিয়া', 'Omar', 'Priya', 'Jon', 'Mita', 'Farid', 'Rumi', 'Sadia'].map((name, i) => ({
  id: i + 1, name, role: ['Editor', 'Author', 'Reviewer'][i % 3], joined: new Date(2024, i, 3 + i), balance: ((i * 7919) % 5000) - 500, active: i % 4 !== 0,
}));

export default function Demo() {
  return (
    <DataTable data={people} pageSize={5} fileName="people" title="People" columns={[
      { key: 'name', title: 'Name' },
      { key: 'role', title: 'Role' },
      { key: 'joined', title: 'Joined' },
      { key: 'balance', title: 'Balance', align: 'right' },
      { key: 'active', title: 'Status', value: row => (row.active ? 'Active' : 'Away'), render: (_, row) => <Tag color={row.active ? 'green' : 'red'}>{row.active ? 'Active' : 'Away'}</Tag> },
    ]} />
  );
}
