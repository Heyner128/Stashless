# Confirm dialog

Asks before something destructive: deleting an inventory or a product, removing a saved item, discarding unsaved changes.

- App: `confirmDelete(dialog, name, sentence)` or `confirm(dialog, { title, message, action })` (`web/src/app/ui/confirm-dialog`); emits true only when the action is picked, so Cancel, Escape and a click outside change nothing.
- The title is the question and names the thing ("Delete Warehouse?"); one sentence says what goes with it and whether it can be undone.
- Cancel (outlined) then the red action (outlined + `button-danger`), labelled with the verb: Delete, Remove, Discard.
