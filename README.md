# willapplewhite.com

Portfolio site for William Applewhite, built with [Astro](https://astro.build/) (started
from the Astro Photo Grid template) and deployed to Netlify on every push to `main`.

## Adding new work

1. Get the image ready (recommended). This caps it at 4000px, converts to sRGB JPEG,
   and leaves your original untouched:

   ```sh
   pnpm images ~/path/to/new-scans          # writes into src/images/
   ```

   Raw scans can be 10–50 MB each; committing them unprocessed makes the repo huge.

2. Put the file directly in `src/images/` to show it in the portfolio grid. Files in
   subfolders (like `src/images/exhibition/`) are not shown in the grid.

3. Optional: add details in `src/data/artwork-details.json`, keyed by file name:

   ```json
   "new-piece-01.jpg": {
     "title": "Title",
     "year": "2026",
     "medium": "Tea, Gouache, & Pen on Board",
     "size": "8x10 in",
     "alt": "Optional description for screen readers",
     "order": 1
   }
   ```

   Title, year, medium and size appear in the lightbox caption. `order` moves a piece
   toward the front (lower first); everything else is sorted by file name.

## Exhibition page

`/exhibition` is currently an archive: works and details only, no prices or buy
buttons, linked from the footer and hidden from search engines. To run a show again:

1. Set `isOpen: true` in `src/data/exhibition.ts` and edit the text there.
2. Update `src/data/exhibition-artworks.json` (image file name, price, Stripe link,
   `"status": "available"` or `"sold"`).
3. Remove the `/exhibition` filter in `astro.config.mjs` so it's in the sitemap.

## Development

```sh
pnpm install
pnpm dev        # local dev server
pnpm build      # type-check + production build into dist/
pnpm check      # astro check + biome
pnpm stylelint  # CSS lint
```

## Credits

- CSS-only justified gallery layout from [Helmut Wandl](https://medium.com/@ehtmlu/css-image-grid-gallery-4ec8824560a1) and [SmolCSS](https://smolcss.dev/#smol-aspect-ratio-gallery)
- [PhotoSwipe](https://photoswipe.com/) lightbox (MIT)
- [Archivo](https://fonts.google.com/specimen/Archivo) typeface (OFL), via Fontsource
