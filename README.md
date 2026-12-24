<p align="center"><img src="docs/logo-full.jpg" alt="Paper Grass: React UI components" width="420"></p>

# papergrass

React components that look like folded paper, with square corners and frosted-glass overlays. Component and
prop names follow [React Suite](https://rsuitejs.com/), but the code is written
from scratch and has no runtime dependencies.

**Docs:** https://smtanbin.github.io/papergrass/

- [Guide](docs/GUIDE.md): themes, forms, dialogs, data tables, date pickers
- [All components](docs/COMPONENTS.md)
- [Differences from React Suite](PARITY.md)

## Install

Until the first release is on npm, install from GitHub:

```bash
npm install github:smtanbin/papergrass
```

```tsx
import { Button, CustomProvider } from 'papergrass';
import 'papergrass/styles.css';

export default function App() {
  return (
    <CustomProvider theme="light">
      <Button appearance="primary">Save</Button>
    </CustomProvider>
  );
}
```

Requires React 18 or later. Themes are `light`, `dark` and `high-contrast`;
colours, radii and shadows are CSS variables starting with `--pg-`.
The paper fibre and folded corner travel with the components; turn them off with
`--pg-grain: none` and `--pg-fold: 0px`.

## DataTable

Not in React Suite. Give it rows and columns; search, sorting, pages and CSV/PDF
download are built in, and it also accepts `Table.Column` children.

```tsx
<DataTable data={rows} fileName="people" columns={[{ key: 'name', title: 'Name' }, { key: 'joined' }]} />
```

It works on the rows you pass it, in the browser. A PDF that contains non-Latin
text (Bengali, Arabic, ...) is made of page images, so its text cannot be selected.

## How close is it to React Suite?

[PARITY.md](PARITY.md) is generated from the TypeScript types and lists every
prop name that is not implemented. The main differences:

- No virtualised lists or tables.
- English strings only; pass your own `locale` for other languages.
- Fewer transition lifecycle callbacks (`onEnter`, `onExiting`, ...).
- CSS shorthand props (`m`, `p`, `w`, ...) are on `Box` only.
- Styles are a static stylesheet, not generated at runtime.
- Matching prop names do not guarantee identical behaviour.

It is not a drop-in replacement, and it has not had a screen reader audit or
visual testing across browsers (only Chromium).

## Develop

```bash
npm install
npm run dev          # docs site
npm test
npm run typecheck
npm run build        # library, in dist/
npm run build:site   # docs site, in site/dist/
npm run api          # regenerate PARITY.md and the docs prop tables
```

## Release

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/);
a Husky hook checks them, and another runs the type check and tests before a push.

On an up-to-date `main`:

```bash
npm version patch
```

(or `minor`, `major`). It bumps the version, commits, tags and pushes. The
"Publish to npm" workflow then tests the tag, publishes it to npm and creates the
GitHub release. Publishing a release by hand on GitHub works too, as does
**Actions → Publish to npm → Run workflow**, which publishes the version in `package.json`.

The workflow publishes with the repository Actions secret `NPM` (an npm access token).

## Licence

MIT
