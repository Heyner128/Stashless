# Skeleton

Grey placeholder lines while a list or a dialog section loads, never "Loading…" text.

- App: three `<span class="skeleton"></span>` and a `<span class="visually-hidden">Loading…</span>` for screen readers, in a table's `*matNoDataRow` or as a list card's rows (`_kit.scss`). They pulse gently, and stand still with reduced motion.
- Once loaded, an empty list shows its empty state instead: why it's empty and what to do next ("No inventories yet. Create one to start counting stock.").
