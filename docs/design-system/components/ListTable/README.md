# ListTable

The list table shows records in a list card; a row opens its record in a dialog.

- App: `mat-table` with `class="list-table"`, `.list-table__row--link` on rows, `.numeric` on number cells (`.numeric--danger`: a count that needs attention, red, e.g. items out of stock; `.numeric--up` / `.numeric--down`: a signed change, +3 green / −3 red), `.list-table__empty` on the no-data row.
- Narrow screens hide secondary columns (the screen's stylesheet hides `.mat-column-<name>`). On phones (≤544px) the number columns hide too and their values follow the name on a second line: `<span class="list-table__sub">4 items · 21 on hand · <span class="numeric--danger">1 out of stock</span></span>` inside the name cell (hidden on wider screens).
