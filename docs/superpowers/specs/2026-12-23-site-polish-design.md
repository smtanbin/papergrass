# Docs site polish: design

## Intent
The published docs (https://smtanbin.github.io/papergrass/) should feel as
finished as a library people would pick up. The author asked to polish the whole
site and chose to write prop descriptions in the library source.
("Why" above is inferred from the request, not stated by the author.)

## Goals
1. Every prop row shown on a docs page has a description.
2. The sidebar always shows where you are and is easy to narrow.
3. The home page shows the paper and glass look with live components.
4. Prop tables lead with each component's own props.

## Non-goals and anti-goals
- No change to library behaviour, types or prop names. Edits under `src/` are
  comments only.
- No new dependencies, no new components, no parity work, no full-text search.
- Failure: descriptions that only restate the name (`disabled`: "Disabled."),
  or that describe something the code does not do.

## Approaches
- **Descriptions as doc comments in `src/` (chosen).** Shows in the docs and in
  editor tooltips, worded per component. Cost: a large diff across most files.
- **A glossary file in the site.** Smaller and leaves the library alone, but
  editors show nothing and one wording per prop name can be wrong for some
  components.

## Design

### Prop descriptions
- 2,561 of 3,203 rows in `site/src/api.json` are blank today (532 prop names).
- Write each from the component's own code, not from React Suite's text. One
  sentence, saying what the prop does here; add the default when there is one.
- Put the comment where the prop is declared, so shared props are written once.
  Where a shared comment is wrong for one component, redeclare it there.
- A prop that turns out to do nothing is not described as if it works. It is
  listed for the author instead of being fixed in this work.
- `npm run api` reports blank rows, and a test fails if any remain.

### Prop tables
- Own props come first.
- `id`, `className`, `style`, `as`, `classPrefix`, `tabIndex` and `aria-*` go in
  a closed "Common props" section under the table. They have descriptions too.

### Sidebar
- On load and on page change, the current entry is scrolled into view.
- Each group heading is a button that collapses it (`aria-expanded`). Groups
  start open; the current page's group is opened.
- Filtering searches all groups, including collapsed ones, and shows
  "No components match" when nothing does.
- On narrow screens the menu closes on Escape or on choosing a page, the page
  behind it does not scroll, and the button reads "Close" while open.

### Home page
- Keep the title, one-line pitch, install snippet and links.
- Replace the rows of component buttons with a live showcase: a few glass and
  paper panels (buttons, form inputs, a date picker, stats and a progress bar,
  a dialog trigger) over a soft green backdrop so the blur is visible.
- One column on narrow screens. Works in light, dark and right-to-left.

## How it is checked
- Type check, tests, library build and site build pass.
- Library JavaScript with comments stripped is identical before and after.
- Chromium screenshots of home, a component page and the menu, at desktop and
  phone widths, light and dark.
- Every docs page still loads without errors.

## Left to the builder
Exact wording, showcase arrangement and colours (from the existing tokens), and
how the work is split into commits.
