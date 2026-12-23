import { Carousel, Slide } from 'papergrass';

export default function Demo() {
  return (
    <Carousel autoplay shape="bar">
      {['#e3f4ec', '#f3eee3', '#e5ecf8'].map((c, i) => <div key={c} style={{ background: c, color: '#303742', display: 'grid', placeItems: 'center' }}>Slide {i + 1}</div>)}
    </Carousel>
  );
}
