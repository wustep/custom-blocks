# Wardrobe

A custom Notion block for browsing a Clothes database, seeing linked Outfits,
and saving a new Outfit from selected pieces.

## Database bindings

Bind the `Clothes` and `Outfits` sources when adding the block in Notion.
Property names in your databases can differ because the block maps them to
semantic keys.

The block matches the Wardrobe page's current schemas:

- `Clothes`: Name, Photo, Category, Color, Brand, Size, Price, and Status.
- `Outfits`: Name, Clothes, Occasion, Season, and Notes.

Returned clothes are hidden. Name is required in both databases. The Clothes
relation is required to create and assemble looks.

## Development

```sh
npm install
npm run dev:block
```

Run `npm run check` and `npm run build:block` before deploying with
`ntn workers deploy`.
