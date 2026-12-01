# Performance

How the site stays fast on a first visit, when nothing is in the browser cache yet. All four pieces below were added together for issue #10, where the first page change after opening the site took seconds.

## HTML cached on Netlify's CDN

Pages are rendered by the server function (TanStack Start on Nitro's `netlify` preset). The `"/**"` route rule in `vite.config.ts` sends `Netlify-CDN-Cache-Control: public, durable, max-age=3600, stale-while-revalidate=86400`, so:

- the CDN answers from its shared (durable) cache instead of waking the function on every visit;
- a cached page is fresh for an hour, then served stale for at most a day while one request refreshes it in the background;
- every deploy clears the cache, so content commits (including mural approvals) still show up right after the deploy.

The same rule also lands in `_headers` for the static files, which Netlify already serves from the CDN; for them it only means a background revalidation after an hour.

## Markdown parsed at build time

`plugins/markdown-content.ts` is a Vite plugin (registered in both `vite.config.ts` and `vitest.config.ts`). Importing a Markdown file with the `?content` query, as the `import.meta.glob` calls in `src/lib/content.ts`, `src/lib/portal-content.ts` and `src/lib/mural.ts` do, returns a `ContentFile`: the front matter (`data`), the raw Markdown (`body`) and the rendered `html` with its `##` `headings`. The browser therefore never downloads a YAML parser or a Markdown renderer.

Collections shown as articles (manuals, news, academic pages, shop items, notices) use `html`; events use `body`, because their card shows the first paragraph as plain text.

## Images shrunk in the build output

`plugins/optimize-images.ts` runs after the whole build and recompresses every image under `public/images` in the client output: at most 1600 px on the longest side (cards never show wider than ~600 CSS px), PNG as palette PNG, JPEG with mozjpeg. A file is only replaced when the result is smaller. The repository keeps the originals and every path stays the same, so content files need no change. The build log prints the total before and after.

## Links preload their page

`defaultPreload: "intent"` in `src/router.tsx` starts loading a page's code when its link is hovered or touched.

## Decisions

- **CDN cache instead of prerendering.** Prerendering would serve static files, but upcoming events (`past`) and open opportunities (`oportunidadeAberta`) depend on today's date; a page frozen at build time would stay wrong until the next deploy and then disagree with the browser during hydration. A cache bounded to a day keeps those right.
- **Explicit header instead of Nitro's `isr` rule.** `isr` allows a year of `stale-while-revalidate`, too long for date-dependent pages.
- **Same format and path for images instead of WebP.** Converting to WebP would cut the posters further but would change every image path in the content; recompressing in place already takes `public/images` from about 20 MB to about 5 MB.
