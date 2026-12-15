# StockTable

A list of items: photo, name and supplier, location, on hand / reorder point, an action column.

- Wrap in a box (`border`, `radius`) that scrolls sideways on small screens; hide secondary columns (Location) below 768px.
- Item cell: 36px photo (`thumb`; a colour square until photos exist), name in the user's words, supplier muted below. SKU codes only where people type or scan them.
- Stock number: tabular, right-aligned, coloured by state (`danger` out, `warning` low, `ink` fine), then "/ reorder point" muted.
- At most four or five columns. If you need more, it's two screens.
