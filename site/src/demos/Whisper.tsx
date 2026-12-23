import { Button, ButtonToolbar, Popover, Tooltip, Whisper } from 'papergrass';

export default function Demo() {
  return (
    <ButtonToolbar>
      <Whisper placement="top" speaker={<Tooltip>Saves your work</Tooltip>}><Button>Hover me</Button></Whisper>
      <Whisper trigger="click" placement="bottom" speaker={<Popover title="Glass">A frosted popover.</Popover>}><Button>Click me</Button></Whisper>
    </ButtonToolbar>
  );
}
