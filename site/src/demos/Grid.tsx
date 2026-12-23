import { Col, Grid, Panel, Row } from 'papergrass';

export default function Demo() {
  return (
    <Grid fluid>
      <Row gutter={16}>
        {[8, 8, 8].map((s, i) => <Col key={i} xs={24} md={s}><Panel bordered>span {s}</Panel></Col>)}
      </Row>
    </Grid>
  );
}
