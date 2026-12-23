# papergrass design

## Intent
A React UI framework with a paper look plus frosted glass, whose components and
docs match [RSuite](https://rsuitejs.com/). Written from scratch.

## Goals
- Every component in RSuite 6.3.1, under the same names and prop names.
- `import { Button } from 'papergrass'` and `import 'papergrass/styles.css'`.
- Light and dark modes.
- A docs site: one page per component with live example, code, props, accessibility.
- A measured prop-parity report (`PARITY.md`).

## Non-goals
- No RSuite runtime dependency and no copied RSuite code or CSS.
  RSuite is installed for development only, to compare public types.
- No translated locale packs (the `locale` mechanism exists; English ships).
- Published to npm on each GitHub release, and the docs site is deployed to GitHub Pages, both at the author's request.

## Look
- Paper: warm off-white surfaces, light grain, soft layered shadows.
- Glass: `saturate(180%) blur(14px)` over a translucent surface (from the
  author's Standard-Style) on navbar, sidebar, drawer, modal and popups.
- Primary green `#019a62`; error `#d73e48`; warning `#ff8000`.

## Approaches
1. Restyle RSuite: close match, far less work, depends on RSuite.
2. Write from scratch: fully owned, more work, complex behaviour is harder.

Chosen by the author: **2, write from scratch**.

## Constraints
React >= 18 (peer), TypeScript, zero runtime dependencies, CSS variables,
`pg-` class prefix.
