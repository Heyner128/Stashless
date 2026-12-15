# Button

Buttons: one primary per screen, secondary for the rest, danger-text for removing stock.

- **Primary** (`primary` fill, `on-primary` text): the one action the screen exists for. Never two on a screen.
- **Secondary** (`canvas-subtle`, `border`): everything else.
- **Danger text** (`danger` on `canvas`): Stock out, Delete. Confirm destructive actions with Undo afterwards, not a dialog before.
- Labels are a verb and an object ("Create purchase lists"). A label can show the result: "Save · 12 on hand".
- 32px high (`control`), 40px (`control-lg`) for Stock in/out and on phones. Disabled at 50% opacity with a reason in the summary line beside it.
