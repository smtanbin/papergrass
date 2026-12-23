import { Button, ButtonGroup, ButtonToolbar } from 'papergrass';

export default function Demo() {
  return (
    <ButtonToolbar>
      <ButtonGroup aria-label="View"><Button>Day</Button><Button active>Week</Button><Button>Month</Button></ButtonGroup>
      <ButtonGroup size="sm" vertical><Button>Up</Button><Button>Down</Button></ButtonGroup>
    </ButtonToolbar>
  );
}
