# AdjustPopover

Square-style popover to change one quantity, with a reason, showing the result before saving.

- Opens under the clicked number; 280px wide, `canvas-overlay`, `border`, `shadow-overlay`.
- Reason decides the amount label: Stock received / Returned → Add, Damaged → Remove, Recount → Counted (sets the number).
- The save button states the new quantity. Escape and Cancel close it.
- Every save is a movement in the ledger.
