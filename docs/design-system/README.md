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

- **Top bar** (56px, dark `topbar` in both themes): mark + "Stashless" at the left, the avatar button at the right. **Side bar** (240px, `nav`): the sections with their icons; the current one is a white `surface` tile with `shadow-card`. On phones the side bar becomes a drawer opened from the top bar, and the user menu opens as a full-width sheet with a Close button.
- **Page head:** page title on the left, at most two controls on the right (a location select, one button).
- **Content:** one box (list, grid or form). A side column only when it holds something people act on.
- **Footer of the box:** a one-line summary on the left ("97 units from 3 suppliers"), the primary button on the right.

## Components

Each component has a README and a `preview.html` you can open in a browser. `tokens.css` (generated from `tokens.json`) and `components/bundle.css` (the shared `.ss-…` classes) are what the previews link; mock-ups can link them too.

- **Button**: primary (one per screen, green with `shadow-button`’s darker bottom edge), secondary (white `surface`, `shadow-button`), danger-text (Stock out). 32px, `radius`, 600 weight.
- **Field**: 13px regular label 4px above a 32px white input or select with a `border-input` edge, focus ring in `link`. Short fields share a row (`.field-row`); hints in 13px `ink-muted`.
- **Card**: white `surface`, `radius-card`, `shadow-card`, 16px padding, 14px semibold title (with actions at its right), fields 12px apart.
- **Dialog** (edit forms): `radius-dialog`, a white title bar and footer that stay put, the grey `canvas` between them holding the form’s cards; a full-screen sheet on phones.
- **Tabs**: text buttons with a count, 2px `selected` underline on the current one, over a `border` rule.
- **Item cell**: 36px photo (or a colour square until photos exist) + name + muted supplier.
- **Stock number**: tabular, coloured by state, followed by "/ reorder point" in `ink-muted` where it helps.
- **Table**: `canvas-subtle` header row at 13px, 1px rows, numbers right-aligned, wrapped in a box that scrolls sideways on small screens.
- **Variant grid**: size × colour table, one SKU per cell, the number is a button; "—" for combinations not sold.
- **Adjust popover**: 280px, reason select, amount, Cancel + "Save · N on hand" (shows the result before saving).
- **Stepper + Stock in/out**: − amount + group, then Stock in (primary) and Stock out (danger text).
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
