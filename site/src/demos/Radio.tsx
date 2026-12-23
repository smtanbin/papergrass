import { Radio, RadioGroup, VStack } from 'papergrass';

export default function Demo() {
  return (
    <VStack>
      <RadioGroup inline defaultValue="a"><Radio value="a">A4</Radio><Radio value="b">A5</Radio></RadioGroup>
      <RadioGroup appearance="picker" defaultValue="day"><Radio value="day">Day</Radio><Radio value="week">Week</Radio></RadioGroup>
    </VStack>
  );
}
