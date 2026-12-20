# Field

A field is a 13px label over a 32px control; short fields share a row.

- App: `<div class="field"><label>…</label><mat-form-field>…</mat-form-field></div>`; `.field-row` puts short fields side by side and wraps them on phones; `.field-hint` under a field for help. A value that can't be changed takes the control's place: `<span class="field-label">Username</span><span class="field-value">sam</span>`, as tall as a control.
- Selects are `app-select`; lists of values (option values) `app-multiple-input`.
