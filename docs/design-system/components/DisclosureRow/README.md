# DisclosureRow

A disclosure row is a list line that opens to show the rest: the summary stays short, the details wait.

- App: `app-disclosure-row [(open)]` with `summary` (title + muted line), `end` (what stays visible, e.g. the stepper or "Out") and the fields as content.
- A new item starts open; saved ones start closed. On phones a closed line shows the count instead of the stepper.
