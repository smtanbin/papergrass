# papergrass

React components that look like folded paper, with square corners and frosted-glass overlays. Component and
prop names follow [React Suite](https://rsuitejs.com/), but the code is written
from scratch and has no runtime dependencies.

**Docs:** https://smtanbin.github.io/papergrass/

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
The paper fibre, grass and folded corner travel with the components; turn them
off with `--pg-grain: none`, `--pg-grass: none` and `--pg-fold: 0px`.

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

1. On an up-to-date `main`, run `npm version patch` (or `minor`, `major`). It
   bumps the version, commits, tags and pushes.
2. On GitHub, publish a release for that tag. The "Publish to npm" workflow
   tests the code and publishes it.

The workflow publishes with the repository Actions secret `NPM` (an npm access token).

## Licence

MIT
