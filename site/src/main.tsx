import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { Button, CustomProvider, Heading, Input, Link, Message, Navbar, Panel, Sidebar, Stack, Text, Theme, Toggle } from 'papergrass';
import pages from './pages.json';
import api from './api.json';
import './site.css';

type Prop = { name: string; type: string; required: boolean; description: string };
const demos = import.meta.glob('./demos/*.tsx', { eager: true }) as Record<string, { default: React.ComponentType }>;
const sources = import.meta.glob('./demos/*.tsx', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
const groups = [...new Set(pages.map(p => p.group))];
const route = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''));

class Boundary extends React.Component<{ children: React.ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() { return this.state.error ? <Message type="error">This example failed: {this.state.error.message}</Message> : this.props.children; }
}

function Props({ name }: { name: string }) {
  const table = api as Record<string, Prop[]>;
  const names = Object.keys(table).filter(k => k === name || k.startsWith(name + '.'));
  return <>{names.map(n => (
    <section key={n}>
      <Heading level={3}>{`<${n}>`} props</Heading>
      <div className="site-props">
        <table>
          <thead><tr><th>Prop</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>{table[n].map(p => <tr key={p.name}><td><code>{p.name}{p.required ? ' *' : ''}</code></td><td><code>{p.type}</code></td><td>{p.description}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  ))}</>;
}

function Page({ name }: { name: string }) {
  const page = pages.find(p => p.name === name);
  if (!page) return <Home />;
  const Demo = demos[`./demos/${name}.tsx`].default;
  return (
    <article key={name}>
      <Text muted>{page.group}</Text>
      <Heading level={1}>{name}</Heading>
      <Text size="lg">{page.description}</Text>
      <Panel bordered shaded header="Example"><Boundary><Demo /></Boundary></Panel>
      <Panel bordered collapsible header="Code"><pre className="site-code">{sources[`./demos/${name}.tsx`]}</pre></Panel>
      <Heading level={3}>Accessibility</Heading>
      <Text>{page.accessibility}</Text>
      {page.covers.map(c => <Props key={c} name={c} />)}
    </article>
  );
}

function Home() {
  return (
    <article>
      <Heading level={1}>papergrass</Heading>
      <Text size="lg">React components that feel like paper and frosted glass, with names and props that follow React Suite.</Text>
      <pre className="site-code">{`npm install github:smtanbin/papergrass

import { Button } from 'papergrass';
import 'papergrass/styles.css';`}</pre>
      <Stack spacing={12} wrap>
        <Button appearance="primary" href="#/Button">Browse components</Button>
        <Button href="https://github.com/smtanbin/papergrass">GitHub</Button>
      </Stack>
      <Text><Link href="https://github.com/smtanbin/papergrass/blob/main/PARITY.md" external>How closely it matches React Suite</Link></Text>
      {groups.map(g => (
        <section key={g}>
          <Heading level={3}>{g}</Heading>
          <Stack wrap spacing={8}>{pages.filter(p => p.group === g).map(p => <Button key={p.name} size="sm" href={`#/${p.name}`}>{p.name}</Button>)}</Stack>
        </section>
      ))}
    </article>
  );
}

function App() {
  const [path, setPath] = React.useState(route);
  const [theme, setTheme] = React.useState<Theme>(() => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [rtl, setRtl] = React.useState(false);
  const [filter, setFilter] = React.useState('');
  const [menu, setMenu] = React.useState(false);
  React.useEffect(() => {
    const change = () => { setPath(route()); setMenu(false); window.scrollTo(0, 0); };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  const shown = pages.filter(p => p.name.toLowerCase().includes(filter.toLowerCase()));
  return (
    <CustomProvider theme={theme} rtl={rtl}>
      <Navbar className="site-top">
        <Navbar.Brand href="#/">papergrass</Navbar.Brand>
        <Button className="site-menu" size="sm" appearance="subtle" aria-expanded={menu} onClick={() => setMenu(!menu)}>Menu</Button>
        <Stack spacing={16} className="site-switches">
          <Toggle label="Dark" checked={theme === 'dark'} onChange={on => setTheme(on ? 'dark' : 'light')} />
          <Toggle label="RTL" checked={rtl} onChange={setRtl} />
        </Stack>
      </Navbar>
      <div className="site-body">
        <nav className={`site-side ${menu ? 'open' : ''}`} aria-label="Components">
          <Input aria-label="Filter components" placeholder="Filter components" value={filter} onChange={setFilter} />
          {groups.map(g => {
            const items = shown.filter(p => p.group === g);
            return items.length ? (
              <div key={g}>
                <div className="site-group">{g}</div>
                {items.map(p => <a key={p.name} href={`#/${p.name}`} aria-current={p.name === path ? 'page' : undefined}>{p.name}</a>)}
              </div>
            ) : null;
          })}
        </nav>
        <main className="site-main">{path ? <Page name={path} /> : <Home />}</main>
      </div>
    </CustomProvider>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
