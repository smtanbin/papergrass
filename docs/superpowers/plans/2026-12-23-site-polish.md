# Docs Site Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Describe every prop, and polish the docs site's prop tables, sidebar and home page.

**Architecture:** Descriptions are doc comments in `src/`, which `scripts/api.mjs` already reads into `site/src/api.json`. The site's sidebar, prop tables and home page move out of `site/src/main.tsx` into their own files so they can be tested.

**Tech Stack:** React, TypeScript compiler API, Vite, Vitest + Testing Library, Playwright (Chromium).

**Spec:** `docs/superpowers/specs/2026-12-23-site-polish-design.md`

## Global Constraints

- Edits under `src/` are comments only. No change to behaviour, types or prop names.
- No new dependencies and no new library components.
- Each description is one sentence saying what the prop does in this component, plus the default when there is one. Read the code first; do not copy React Suite's text; do not restate the name (`disabled` → "Disabled." is a failure).
- A prop that does nothing is not described as working: describe it as "Accepted but has no effect." and list it in `docs/superpowers/plans/2026-12-23-site-polish-findings.md`.
- Common props are exactly those matching `/^(aria-.*|id|className|style|as|classPrefix|tabIndex)$/`.
- Each task ends with type check and tests passing, then commit and push to `main` (which redeploys the site).

## Review Focus

- Filtering while a group is collapsed: matches still show, and clearing the filter restores the collapsed state. (Task 8)
- Phone menu left open while the window widens: the page must scroll again. (Task 8)
- Filter text with capitals or surrounding spaces (`"  DATE "`): still matches. (Task 8)
- A hash naming no page (`#/Nope`): home shows, sidebar marks nothing, no crash. (Task 8)
- A component whose props are all common: no empty main table. (Task 7)

---

### Task 1: Blank-description report and comments-only check

**Files:**
- Modify: `scripts/api.mjs`
- Create: `scripts/comments-only.mjs`

**Interfaces:**
- Produces: `node scripts/api.mjs --blank [fileSubstring]` prints one line per blank row, `<Component>.<prop>  <src file>:<line>`, then `blank N`; exits 1 when N > 0. Without `--blank` behaviour is unchanged.
- Produces: `node scripts/comments-only.mjs <base-ref>` transpiles every `src/**/*.ts(x)` with `removeComments` at `<base-ref>` and in the working tree, prints differing files, exits 1 if any differ.

- [ ] **Step 1:** Add the `--blank` mode (location comes from the property's first declaration).
- [ ] **Step 2:** Run `node scripts/api.mjs --blank | tail -1`. Expected: `blank 2561`.
- [ ] **Step 3:** Write `scripts/comments-only.mjs` using `ts.transpileModule` and `git show <ref>:<file>`; a file added or removed counts as differing.
- [ ] **Step 4:** Run `node scripts/comments-only.mjs HEAD`. Expected: no output, exit 0. Change one string literal in `src/`, run again, expect that file listed, then revert.
- [ ] **Step 5:** Commit and push.

### Tasks 2–6: Descriptions

Each task has the same steps over its own files. `BASE` is the commit made by Task 1.

| Task | Files under `src/` |
|---|---|
| 2 | `Layout/`, `Typography/`, `Button/`, `CustomProvider/`, `internal/` |
| 3 | `Data/`, `Feedback/`, `Calendar/`, `Carousel/`, `Table/` |
| 4 | `Navigation/`, `Overlay/`, `Utility/` |
| 5 | `Input/`, `Choice/`, `Range/`, `Form/`, `Uploader/`, `Schema/`, `InlineEdit/`, `ColorPicker/` |
| 6 | `Picker/`, `Tree/`, `Cascader/`, `DatePicker/`, `Hooks/` |

- [ ] **Step 1:** `node scripts/api.mjs --blank <dir>` for each directory, to get the list.
- [ ] **Step 2:** Read each component, then write `/** … */` where the prop is declared. Where a shared comment is wrong for one component, redeclare the prop there with the same type.
- [ ] **Step 3:** Re-run Step 1. Expected: `blank 0` for every directory of this task.
- [ ] **Step 4:** `npm run api && npm run typecheck && npm test && node scripts/comments-only.mjs BASE`. Expected: all exit 0.
- [ ] **Step 5:** Commit (including `site/src/api.json`) and push.

Task 6 also adds `test/docs.test.ts`, run after Step 4:

```ts
// @vitest-environment node
import { execFileSync } from 'node:child_process';
test('every documented prop has a description', () => {
  execFileSync('node', ['scripts/api.mjs', '--blank'], { stdio: 'pipe' });
}, 60_000);
```

### Task 7: Prop tables

**Files:**
- Create: `site/src/Props.tsx` (moved out of `main.tsx`)
- Modify: `site/src/main.tsx`, `site/src/site.css`
- Test: `test/site.test.tsx`

**Interfaces:**
- Produces: `export type Prop = { name: string; type: string; required: boolean; description: string }`
- Produces: `export function PropTables({ name, table }: { name: string; table: Record<string, Prop[]> })`

- [ ] **Step 1:** Failing tests: with `table = { X: [className, size] }`, `size` is in the first table and `className` is inside a closed `<details>` whose summary is `Common props`; with `table = { X: [className] }` there is exactly one `table` element, inside the `<details>`.
- [ ] **Step 2:** Run `npx vitest run test/site.test.tsx`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement with native `<details>`.
- [ ] **Step 4:** Run tests and type check. Expected: PASS.
- [ ] **Step 5:** Commit and push.

### Task 8: Sidebar and phone menu

**Files:**
- Create: `site/src/Sidebar.tsx`
- Modify: `site/src/main.tsx`, `site/src/site.css`
- Test: `test/site.test.tsx`

**Interfaces:**
- Produces: `export function Sidebar(props: { pages: { group: string; name: string }[]; current: string; open: boolean; onClose: () => void })`

- [ ] **Step 1:** Failing tests, each rendering `Sidebar` with two groups:
  - the `current` link has `aria-current="page"` and `scrollIntoView` (mocked) was called on it
  - clicking a group button sets `aria-expanded="false"` and hides its links; a new `current` in that group reopens it
  - with the group collapsed, filtering `"  DATE "` shows the matching link; clearing the filter hides it again
  - filtering `zzz` shows `No components match`
  - `current="Nope"` renders with no `aria-current`
  - `open` true: `document.body.style.overflow === 'hidden'`; Escape calls `onClose`; rerender with `open` false restores `''`
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. In `main.tsx` the header button reads `Close` while open, and `open` passed down is `menu && !wide` using `useMediaQuery('md')`, so widening releases the scroll lock.
- [ ] **Step 4:** Run tests and type check. Expected: PASS.
- [ ] **Step 5:** Commit and push.

### Task 9: Home showcase

**Files:**
- Create: `site/src/Home.tsx`, `site/src/home.css`
- Modify: `site/src/main.tsx`
- Test: `test/site.test.tsx`

**Interfaces:**
- Produces: `export function Home()`

- [ ] **Step 1:** Failing test: `Home` renders the heading `papergrass`, the `npm install github:smtanbin/papergrass` text, a `Browse components` link, a date picker (`role="combobox"`), a `progressbar`, and a button that opens a `dialog`; it renders no link to `#/IconButton`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the panels from the spec with `papergrass` components: glass and paper panels over a soft green backdrop built from `--pg-` tokens, one column under 768px, logical CSS properties so right-to-left works.
- [ ] **Step 4:** Run tests and type check. Expected: PASS.
- [ ] **Step 5:** Commit and push.

### Task 10: Verify

- [ ] **Step 1:** `npm run typecheck && npm test && npm run build && npm run build:site && node scripts/comments-only.mjs BASE`. Expected: all exit 0.
- [ ] **Step 2:** In Chromium, screenshot home, a component page and the open menu at 1200px and 390px, light and dark, plus home in RTL; look at each and fix what is wrong.
- [ ] **Step 3:** Load every page in `site/src/pages.json`. Expected: no errors except the Image page's intentional missing file.
- [ ] **Step 4:** Commit, push, confirm the Pages run succeeds and the live home page loads.
