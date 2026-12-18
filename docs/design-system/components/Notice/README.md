# Notice

What an action did, after every create, save and delete.

- App: `inject(NoticeService).show($localize\`Saved ${name}:name:\`)` (`web/src/app/ui/notice`): a Material snackbar, one dark line at the bottom of the screen for 4 seconds, announced politely to screen readers.
- Names the thing, verb first: "Created Warehouse", "Saved Warehouse", "Deleted T-shirt", "Removed Item 1". No exclamation marks.
- The same everywhere: inventories, products, items and the profile. Errors don't use it: they stay in the dialog footer or the card's `.status`.
