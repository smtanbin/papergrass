import { RangeSlider, Slider } from 'papergrass';

export default function Demo() {
  return (
    <div style={{ maxWidth: 360 }}><Slider defaultValue={40} progress /><RangeSlider defaultValue={[20, 70]} /><Slider step={25} graduated progress defaultValue={50} renderMark={v => v} /></div>
  );
}
