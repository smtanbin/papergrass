import { Button, Input, Tag, TagGroup, Text, VStack, useBreakpointValue, useClipboard, useLocaleSearch, useMediaQuery } from 'papergrass';

export default function Demo() {
  const { copy, copied } = useClipboard();
  const [wide] = useMediaQuery('lg');
  const size = useBreakpointValue({ xs: 'small', md: 'medium', xl: 'large' });
  const search = useLocaleSearch([{ label: 'Crème' }, { label: 'Kraft' }, { label: 'Vellum' }]);
  return (
    <VStack>
      <Button onClick={() => copy('npm i papergrass')}>{copied ? 'Copied' : 'Copy install command'}</Button>
      <Text>Wide screen: {String(wide)} · breakpoint value: {size}</Text>
      <Input placeholder="Filter" onChange={search.onSearch} aria-label="Filter" />
      <TagGroup>{search.items.map(i => <Tag key={i.label}>{i.label}</Tag>)}</TagGroup>
    </VStack>
  );
}
