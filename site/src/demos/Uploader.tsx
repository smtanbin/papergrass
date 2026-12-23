import { Button, Uploader } from 'papergrass';

export default function Demo() {
  return (
    <Uploader action="/upload" autoUpload={false} draggable multiple listType="picture-text"><Button block>Drop files or click to choose</Button></Uploader>
  );
}
