# ListCard

A list card holds rows that run edge to edge: options, stock lines, a table.

- App: `<section class="list-card">` with a `.card__header` (title + a `.field-hint` count), rows (`.list-card__row`, `app-disclosure-row`, `.list-table`), an `.empty-state` when there are none, and an `.add-row` last.
- The empty state says what to do next: "No items yet. Add one to start counting its stock."
