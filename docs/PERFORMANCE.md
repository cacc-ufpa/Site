# Performance

How the site stays fast on a first visit, when nothing is in the browser cache yet.

## Static HTML

Every page is built to an HTML file (see [ARCHITECTURE.md](ARCHITECTURE.md)), which Netlify serves from its CDN. Markdown, YAML and the content schemas run only at build time; the browser downloads none of them.

## JavaScript only where needed

Pages ship one small bundle with the scripts in `src/scripts/` and Astro's page-change router. React loads only on the home page (the mural board) and on `/mural/enviar` (the drawing tools); the board loads after the rest of the page, since it is `client:only`.

## Images

- `integrations/optimize-images.ts` runs after the build and recompresses every image under `public/images` in `dist/`: at most 1600 px on the longest side (cards never show wider than ~600 CSS px), PNG as palette PNG, JPEG with mozjpeg. A file is only replaced when the result is smaller. The repository keeps the originals and every path stays the same, so content files need no change. The build log prints the total before and after (about 20 MB down to about 5 MB).
- The home hero photo goes through `astro:assets`, which writes WebP versions in four widths with `srcset`, so phones don't download the desktop size.
- Card images load lazily.

## Links preload their page

Every internal link prefetches its page on hover (`prefetch` in `astro.config.ts`), so the page change after a click usually needs no network.

## Decisions

- **Same format and path for content images instead of WebP.** Converting to WebP would cut the posters further but would change every image path in the content; recompressing in place already gets most of the gain.
- **Prefetch on hover instead of on viewport.** Prefetching every visible link would download most of the site on the home page, which links to everything.
