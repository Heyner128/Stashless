# DialogLayout

The dialog layout frames every create and edit dialog: a title bar and footer that stay put, white cards on grey between them.

- App: `app-dialog-layout` (`web/src/app/ui`) inside the dialog's `<form>`: `heading`, `subtitle`, `closeLink`, `backLink`, `[(detailsOpen)]` (adds Edit details), `status` (error in the footer); slots `dialogActions` and `dialogFooter`.
- One filled button, in the footer. On phones it is a full-screen sheet with the footer at the bottom.
- Opened from a list route child with `RouteDialogComponent`, so the URL names what is edited.
