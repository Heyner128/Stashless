# Field error

A field's problem, under it, instead of the browser's bubble.

- App: `appValidate` on the `<form>` (`web/src/app/ui/validate`). On submit it writes each invalid control's error into a `.field-error` in its `.field` and adds `.field--invalid` (red outline); the form's submit handler only runs once every field is valid. Errors update as the person types.
- Constraints stay the native ones: `required`, `min`/`max`, `minlength`, `pattern`, `type="email"`, and `setCustomValidity()` for checks across fields ("The passwords don’t match"). Messages are short: "Required", "At least 0", "At least 4 characters", "Enter an email address"; `data-error` on a control replaces "Required" (app-select says "Choose one", option values "Add at least one value"), and `data-pattern-error` says what a `pattern` asks for (the password rules).
- While the error shows, it takes the place of the field's `.field-hint`.
- The control gets `aria-invalid` and `aria-describedby` pointing at the error. Server errors stay in the dialog footer.
