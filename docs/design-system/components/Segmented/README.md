# Segmented

A segmented control picks one of two to four choices that apply at once.

- App: `<app-segmented label="Theme" [segments]="…" [(value)]="…" iconOnly />`: a radio group, the current choice a white tile on grey.
- Icon-only segments carry their names as tooltips and accessible names.
- Used at the end of the user menu for the theme (System, Light, Dark), right-aligned under a rule, with no label.
