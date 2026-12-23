# papergrass Implementation Plan

**Goal:** A from-scratch React component library matching RSuite's component set.
**Architecture:** One folder per family under `src/`, shared helpers in
`src/internal/`, one stylesheet per batch in `src/styles/`, docs app in `site/`.
**Tech Stack:** React, TypeScript, Vite, Vitest + Testing Library.
**Spec:** `docs/superpowers/specs/2026-12-23-papergrass-design.md`

## Global Constraints
- Zero runtime dependencies; React >= 18 peer.
- RSuite component and prop names; `pg-` class prefix; colours only via tokens.
- Every batch: tests pass, typecheck passes, commit, push.

## Review Focus
- Controlled vs uncontrolled: `value` must win over internal state.
- Disabled / readOnly controls must not fire `onChange`.
- Overlays: Escape and outside click close; focus returns to the trigger.
- Empty data in pickers, table and tree renders an empty state, not a crash.
- Month-end date arithmetic (31 Jan + 1 month) must not skip a month.

## Tasks
- [ ] 1. Foundation: tooling, tokens, internal helpers, CustomProvider, buttons, layout, typography
- [ ] 2. Data display and feedback, Table, Calendar, Carousel, toaster
- [ ] 3. Navigation and overlays
- [ ] 4. Forms, inputs, Schema
- [ ] 5. Pickers, trees, cascaders, date and time, hooks
- [ ] 6. Docs site, prop table extraction, PARITY.md, README, GitHub Pages workflow
