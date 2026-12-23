import { Button, Card, CardGroup } from 'papergrass';

export default function Demo() {
  return (
    <CardGroup columns={2}>
      <Card shaded><Card.Header>Notebook</Card.Header><Card.Body>Ruled, 120 pages.</Card.Body><Card.Footer><Button size="sm">Open</Button></Card.Footer></Card>
      <Card shaded="hover"><Card.Body>Hover to lift.</Card.Body></Card>
    </CardGroup>
  );
}
