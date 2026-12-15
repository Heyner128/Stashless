# VariantGrid

Size × colour table of one product's SKUs; each quantity is a button that opens the adjust popover.

- Rows are the first option (Size), columns the second (Colour). A product with one option is a single column; three options get a select for the third.
- One SKU per cell; the number is a button with `aria-label` "Red, L: 0 on hand".
- "—" for a combination that isn't sold.
- The open cell gets `warning-subtle` fill and a 2px `selected` ring.
