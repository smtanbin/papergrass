import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { Button, CustomProvider, Heading, Link, Message, Navbar, Panel, Stack, Text, Theme, Toggle, useMediaQuery } from 'papergrass';
import pages from './pages.json';
import { Sidebar } from './Sidebar';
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
          <tbody>{table[n].map(p => <tr key={p.name}><td><code>{p.name}{p.required ? ' *' : ''}</code></td><td><code>{p.type}</code></td><td>{p.description.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</td></tr>)}</tbody>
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
      <Panel bordered header="Example"><Boundary><Demo /></Boundary></Panel>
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
      <img className="site-mark" src="./logo-paper.webp" alt="" width={260} height={237} />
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

const repo = 'https://github.com/smtanbin/papergrass';

function Footer() {
  return (
    <footer className="site-foot">
      <Text muted>© 2026 smtanbin. Released under the <Link href={`${repo}/blob/main/LICENSE`} external>MIT licence</Link>.</Text>
      <nav aria-label="Project links">
        <Link href={repo} external>GitHub</Link>
        <Link href={`${repo}/blob/main/docs/GUIDE.md`} external>Guide</Link>
        <Link href={`${repo}/releases`} external>Releases</Link>
        <Link href={`${repo}/issues`} external>Report a problem</Link>
      </nav>
    </footer>
  );
}

function App() {
  const [path, setPath] = React.useState(route);
  const [theme, setTheme] = React.useState<Theme>(() => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [rtl, setRtl] = React.useState(false);
  const [menu, setMenu] = React.useState(false);
  React.useEffect(() => {
    const change = () => { setPath(route()); setMenu(false); window.scrollTo(0, 0); };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  const [wide] = useMediaQuery('md');
  const close = React.useCallback(() => setMenu(false), []);
  const switches = (
    <Stack spacing={16}>
      <Toggle label="Dark" checked={theme === 'dark'} onChange={on => setTheme(on ? 'dark' : 'light')} />
      <Toggle label="RTL" checked={rtl} onChange={setRtl} />
    </Stack>
  );
  return (
    <CustomProvider theme={theme} rtl={rtl}>
      <Navbar className="site-top">
        <Navbar.Brand href="#/" className="site-brand"><img src="./logo.svg" alt="" width={34} height={32} />papergrass</Navbar.Brand>
        <div className="site-switches">{switches}</div>
        <button type="button" className="site-menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <span className="site-burger" aria-hidden="true" />{menu ? 'Close' : 'Menu'}
        </button>
      </Navbar>
      <div className="site-body">
        <Sidebar pages={pages} current={path} open={menu && !wide} onClose={close} footer={<div className="site-only-phone">{switches}</div>} />
        <main className="site-main">{path ? <Page name={path} /> : <Home />}</main>
      </div>
      <Footer />
    </CustomProvider>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
