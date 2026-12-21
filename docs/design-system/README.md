# Stashless

Stock you can count on. Stashless is inventory for small shops: products with variants (SKUs), stock per location, and a record of every movement. This system is how its screens look and read. Use it for every new feature mock-up, including the roadmap work.

## Principles

1. **One job per screen.** Each screen answers one question: what should I reorder, how much of this product do I have, what happened to this item. Everything else is a link away. When a screen feels full, remove things rather than shrinking them.
2. **The number is the interface.** Quantities are the main content. Set them in tabular numerals, right-aligned, and make each one clickable to change it. Colour says the state: ink is fine, `warning` is low, `danger` is out.
3. **White cards on a grey page.** Content sits in `surface` cards (`radius-card`, `shadow-card`) on the grey `canvas`, in the style of Shopify’s admin. Inside a card, 1px `border` rules separate rows and framed blocks. Floating things (popovers, menus, dialogs) get `shadow-overlay`.
4. **Plain words, real data.** Write labels the way a shop owner talks: "Stock in", "Needs reorder", "On hand". Show real names ("Shirt, red, L") before codes. Never a greeting, a slogan or an exclamation mark.
5. **Every change leaves a trace.** Stock only changes through a movement with a reason. After an action, show what happened and offer Undo.

These come from design systems written before AI tools (GitHub Primer's density and sizes, Shopify Polaris's purposeful colour, IBM Carbon's productive tables, Basecamp's plain language) and from how competing inventory apps work (below).

## What we don't do

These are the patterns that make AI-generated apps look alike. Leave them out:

- Purple, indigo or blue-to-purple gradients; any gradient fill.
- A row of four identical number cards ("KPI tiles") at the top of a page.
- Rounded pills for statuses or filters. Status is a coloured number or word, filters are tabs or a select.
- Radii above 16px, glass/blur, glows, coloured left borders on cards.
- Section labels in spaced-out capitals, "eyebrows" above titles.
- "Good morning, …" greetings, marketing copy inside the app.
- Emoji as icons. Icons are Material Symbols (outlined) in the app, simple stroke icons in mock-ups, always with a text label or `aria-label`.
- Dark themes with neon accents as the default look.

## Patterns borrowed from competitors

| From | Pattern | Where we use it |
|---|---|---|
| Shopify admin | View tabs over a list (All · Needs reorder · Out of stock) with counts | Stock list |
| Shopify admin | "On hand" as the name of the quantity; a reason on every adjustment | Everywhere |
| Square for Retail | Click the on-hand number to open a small adjust popover with a reason | Variant grid, lists |
| Sortly | A photo beside every item, so people recognise it before reading | Lists, product header |
| BoxHero | Big **Stock in** / **Stock out** buttons beside a quantity stepper | Ledger |

## Foundations

**Colour.** Grey `canvas` page, white `surface` cards, `ink` text, `border` rules, `canvas-subtle` for table headers and hovered rows, a dark `topbar` and a grey `nav` side bar. One `primary` (deep green) button per screen. `selected` (orange) marks the current tab and the selected cell, nothing else. State colours: `danger` out, `warning` low, `success` stock in. Each has a `-subtle` background for when a cell or banner needs a fill. `brand` (#669966) is the logo green only: it is too light for text or buttons. Every colour has a dark value; the app follows the OS setting unless the user picks Light or Dark.

**Type.** Red Hat, the brand's family, from Google Fonts. `Red Hat Display` for the page title and the word mark, `Red Hat Text` for everything else, `Red Hat Mono` for SKU codes only. 14px body, 20px page titles, 13px captions; nothing below 12px. Numbers use `font-variant-numeric: tabular-nums`. Sentence case everywhere.

**Size and space.** 32px controls (`control`), 8px radius on controls, 12px on cards, 16px on dialogs, breakpoints 544 / 768 / 1012px. Spacing steps 4, 8, 12, 16, 24, 32. Table rows with a photo are 56px (`row`), ledger rows 36px. Single-column pages stop at 880px (`content-max`). Phones: controls grow to 40px with a 44px hit area.

**Logo.** The mark is the green box (`web/public/logo-image.svg`); `logo.svg` is mark plus word. The word in `logo-text.svg` and `logo.svg` is black, so in dark mode draw the mark alone and set the word "Stashless" in `brand-name` type in `ink`.

## Screen anatomy

- **Top bar** (56px, dark `topbar` in both themes): mark + "Stashless" at the left, the user menu button at the right. The menu ends with the theme: three icons (System, Light, Dark) at its right edge. **Side bar** (240px, `nav`): the sections with their icons; the current one is a white `surface` tile with `shadow-card`. On phones the side bar becomes a drawer opened from the top bar, and the user menu opens as a full-width sheet with a Close button.
- **Page head** (`.page-header`): page title on the left, at most two controls on the right (one primary button).
- **Content:** one list card (a table, or rows). Creating or editing opens a dialog over the list, so the URL still names it (`/inventories/create`, `/inventories/:id`).
- **Dialog:** title bar (title, a muted line with "Edit details", actions, close), grey body with white cards, footer with the error on the left and the one primary button on the right. A full-screen sheet on phones.

## The kit: what screens are built from

Screens are assembled from these pieces and nothing else: a screen's stylesheet only lays out its own content (widths, grid columns, which columns hide on phones). It never sets shadows, radii or literal colours; `npm run lint:styles` (in CI) fails if it does. When a screen needs something the kit lacks, add it to the kit and to this list. Each piece has a README and a `preview.html` under `components/`; they render, light and dark, on the [design-system artifact](https://claude.ai/artifact/TXNvCVFVa3Xt3mvFrmxioF). `components/bundle.css` uses the app's class names, so mock-ups built with it read like the code.

Classes live in `web/src/scss/_kit.scss` (fields and Material overrides in `material.scss`); components in `web/src/app/ui/`.

| Piece | Use it for | How |
|---|---|---|
| Page header | Every page's title row | `<div class="page-header"><h1>Products</h1><a matButton="filled">New product</a></div>` |
| Card | A group of fields | `<section class="card"><h2>Account</h2>…fields…</section>`; `.card__header` for a title with things at its right, `.card__footer` for actions under an edge-to-edge rule, `.card__end` for a lone button (Delete) at the end |
| List card | Rows that run edge to edge: a table, stock lines, options | `<section class="list-card">` with a `.card__header`, then rows: `.list-card__row`, `app-disclosure-row`, or a `.list-table`; ends with an optional `.add-row` |
| Add row | "+ Add item" as a list card's last row | `<button type="button" class="add-row"><mat-icon>add</mat-icon><span>Add item</span></button>` |
| List table | A `mat-table` of records | `class="list-table"` on the table, `.list-table__row--link` on rows that open something, `.numeric` on number cells (plus `.numeric--danger` for a count that needs attention, such as items out of stock; a change to stock keeps its sign, `.numeric--up` green for +3, `.numeric--down` red for −3), `.list-table__empty` on the `*matNoDataRow`. Hide secondary columns with `.mat-column-<name>` in the screen's stylesheet; on phones (≤544px) hide the number columns too and repeat their values in a `.list-table__sub` line inside the name cell, so each row reads as two lines |
| Dialog layout | Every create/edit dialog | `app-dialog-layout` as the only child of the dialog's `<form>` (or `<div class="form-dialog__body">`): inputs `heading`, `subtitle`, `closeLink`, `backLink`/`backLabel`, `[(detailsOpen)]` (shows Edit details), `status` (error); slots `dialogActions` (title bar) and `dialogFooter` (the primary button). Content: `.card` and `.list-card` sections. The route uses `RouteDialogComponent` (`data.form`, `data.width`) |
| Disclosure row | A list line that opens to show more (stock items) | `<app-disclosure-row [(open)]>` with `summary` (title + muted line), `end` (things that stay visible, e.g. a stepper) and the panel's fields as content |
| Stepper | Whole quantities that can't go below 0 | `<app-stepper [(value)]="quantity" name="quantity" />`: − input + in one 32px control |
| Segmented control | Two to four choices, one picked (theme; later filters) | `<app-segmented label="Theme" [segments]="…" [(value)]="…" iconOnly />`; a radio group, the current one a white tile. `--segment-width/height` for bigger targets |
| Field | A label over its control | `<div class="field"><label for="x">Name</label><mat-form-field><input matInput id="x"></mat-form-field></div>`; short fields side by side in `.field-row`; help in `.field-hint`; a value that can't be changed: `<div class="field"><span class="field-label">Username</span><span class="field-value">sam</span></div>` |
| Select, multiple input | A choice from a list; a list of values (option values) | `app-select`, `app-multiple-input` (Material select and chips, styled to match the fields) |
| Buttons | Actions | `matButton="filled"` once per screen (green), `matButton="outlined"` for the rest, `outlined` + `button-danger` for Delete, `button-text-danger` for a quiet destructive link, `.link-button` for a button that reads as a link |
| Status | The result of an action next to its button | `<span class="status" [class.status--error]="failed">Saved</span>` (success green, errors red) |
| Details | Facts about something, label beside value, for support (the error page: address, what happened, when) | `<dl class="details"><dt>Address</dt><dd class="details__code">/inventories/42</dd><dt>What</dt><dd>Not found (404)</dd></dl>` inside a card: a grey framed block, 13px, muted labels; `.details__code` sets a URL or code in mono |
| Empty state | A list with nothing in it yet | `<p class="empty-state">No items yet. Add one to start counting its stock.</p>` inside the list card; in a table's `*matNoDataRow`, one line that says what to do next, with a link ("No inventories yet. Create one to start counting stock.") |
| Notice | What an action did, after every create, save and delete | `NoticeService.show($localize\`Saved ${name}:name:\`)`: one dark line at the bottom of the screen (a snackbar, 4 seconds) that names the thing: "Created Warehouse", "Saved Warehouse", "Deleted T-shirt", "Removed Item 1". Errors stay in the dialog footer or the card's `.status` |
| Confirm dialog | Asking before something destructive (delete, remove a saved item, discard changes) | `confirmDelete(dialog, name, sentence)` or `confirm(dialog, { title, message, action })` from `ui/confirm-dialog`: a small dialog, the question as title ("Delete Warehouse?"), one sentence on what goes, Cancel and a red action. Emits true only when the action is picked |
| Field errors | Required fields and number ranges | `appValidate` on the `<form>` (instead of `ngNativeValidate`): on submit, each invalid control's error goes under it in its `.field` (`.field-error`, red 13px; `.field--invalid` turns the outline red) instead of the browser's bubble, and the submit handler only runs once all are valid. Constraints stay native (`required`, `min`, `minlength`, `pattern`, `type="email"`, `setCustomValidity()` for checks across fields); `data-error` on a control replaces "Required", `data-pattern-error` says what a `pattern` asks for; the error hides the field's `.field-hint` while it shows. Server errors stay in the footer |
| Skeleton | A list or dialog section still loading | `<span class="skeleton"></span>` ×3 (grey pulsing lines) plus `<span class="visually-hidden">Loading…</span>`, in the table's `*matNoDataRow` or as a list card's rows; never "Loading…" text |
| Unsaved changes | Closing a dialog with changes | The form implements `DialogForm.hasChanges()` (compare the form's state with the one loaded or last saved); `unsavedChangesGuard` on the dialog route asks "Discard changes?" when the close button, Escape, a click outside or the back button would lose them |
| Auth card | Login and signup (auth project) | `.auth-page` holds the `.auth-brand` (logo and word mark) and one `<section class="card auth-card">`: narrow, centred, full-width fields and one filled button; under the form a `.auth-card__switch` line links to the other page, and `.auth-card__alt` (a rule, a sentence, an outlined button) offers a second way in, the demo |

### Building a screen

- **A list page:** `.page-header` (title + one filled button), then a `.list-card` holding a `.list-table`; rows link to the edit dialog; rows show what matters about the stock (counts, on hand), not dates; search, filters and sort (#23) go in a toolbar row at the top of the list card, above the table, never in the page header; `<router-outlet (deactivate)="ngOnInit()" />` under it reloads the list when a dialog closes. Add `create` and `:id` child routes with `RouteDialogComponent`.
- **A create or edit dialog:** `<form>` → `app-dialog-layout` → a `.card` of fields (on edit, hidden behind Edit details when the screen's job is something else) and a `.list-card` of what the record holds → the primary button in `dialogFooter`.
- **A list of things inside a record:** a `.list-card` with a `.card__header` (title + a `.field-hint` count), `app-disclosure-row`s or `.list-card__row`s, an `.empty-state` when there are none, and an `.add-row`.
- **A settings page:** `.page-header`, then one `.card` per job, each with a `.card__footer` holding its button and `.status`.

## Patterns for planned features

These were drawn for the roadmap's mock-ups and aren't built yet; each has a folder under `components/` and renders on the artifact in the group "Planned (not built yet)". When one is built, it joins the kit above.

- **Tabs**: text buttons with a count, 2px `selected` underline on the current one, over a `border` rule.
- **Item cell**: 36px photo (or a colour square until photos exist) + name + muted supplier.
- **Stock number**: tabular, coloured by state, followed by "/ reorder point" in `ink-muted` where it helps.
- **Variant grid**: size × colour table, one SKU per cell, the number is a button; "—" for combinations not sold.
- **Adjust popover**: 280px, reason select, amount, Cancel + "Save · N on hand" (shows the result before saving).
- **Stock in/out**: the stepper, then Stock in (primary) and Stock out (danger text).
- **Banner**: `success-subtle` with `success-border`, one sentence of what happened, Undo.

## Writing

- Name things the user's way: products, variants, stock, locations, suppliers, movements. Say "SKU" only next to a code.
- Buttons are verbs with an object: "Create purchase lists", "Receive stock", "Save · 12 on hand".
- Confirmations say what changed and where: "Created 3 purchase lists: Acme Textiles (37), Clay & Co (24), Wickworks (20)."
- Empty states say why it's empty and what's fine: "Nothing here. Every item in this view is above its reorder point."
- Mark sample data once, in a small line: "Sample data."
- The app ships in English, Spanish and French: leave room for text 30% longer.

## Reference

The interactive mock-ups this system was taken from: the "Stashless — 3 design directions" canvas (Stock and reorder, Product with variant grid, Stock ledger). The app's own tokens, in `web/src/scss/variables.scss`, mirror `tokens.json`: change both together. The features these screens are for are in [the roadmap](../roadmap.md).
