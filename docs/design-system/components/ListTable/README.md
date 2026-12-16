# ListTable

The list table shows records in a list card; a row opens its record in a dialog.

- App: `mat-table` with `class="list-table"`, `.list-table__row--link` on rows, `.numeric` on number cells, `.list-table__empty` on the no-data row.
- Narrow screens hide secondary columns (the screen's stylesheet hides `.mat-column-<name>`).
