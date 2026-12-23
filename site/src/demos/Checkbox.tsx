import { Checkbox, CheckboxGroup } from 'papergrass';

export default function Demo() {
  return (
    <CheckboxGroup inline defaultValue={['a']}><Checkbox value="a">Paper</Checkbox><Checkbox value="b">Glass</Checkbox><Checkbox indeterminate>Mixed</Checkbox></CheckboxGroup>
  );
}
