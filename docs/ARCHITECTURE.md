# Architecture

The site is fully static: `astro build` reads the Markdown in `content/`, renders every page to HTML in `dist/`, and Netlify serves those files. There is no server code, database or login. The only interactive parts that need React are the mural tools.

## Project layout

| Path                     | What it holds                                                                                                     |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `content/`               | One folder per collection, one Markdown file per item (see the content guide).                                    |
| `src/content.config.ts`  | Declares the collections: which folder each reads and which schema validates it.                                  |
| `src/lib/schemas.ts`     | Zod schemas for every collection's front matter. Plain Zod, so the mural scripts (plain Node) use them too.       |
| `src/lib/content.ts`     | Pure rules shared by pages and tests: today in Belém, past events, open opportunities, date and price formatting. |
| `src/lib/collections.ts` | What each page reads: published entries only, sorted, with the file name as `slug`.                               |
| `src/pages/`             | One file per route. `[slug].astro` files generate a page per entry of news, manuals and academic pages.           |
| `src/layouts/Base.astro` | Head tags, header, footer and the page-change setup shared by every page.                                         |
| `src/components/`        | Astro components (cards in `cards/`), the mural's React islands in `mural/` and the few UI primitives in `ui/`.   |
| `src/scripts/`           | Small browser scripts: decoding titles, card spotlight, header, category filters, shop dialogs, backgrounds.      |
| `scripts/`               | Mural moderation scripts run by GitHub Actions.                                                                   |
| `integrations/`          | Astro integration that recompresses `public/images` after the build.                                              |
| `public/_redirects`      | Netlify redirects from addresses of removed pages.                                                                |

## How a page is built

A page calls the getters in `src/lib/collections.ts`, which read a collection through Astro's content layer. Each file's front matter is parsed with its schema from `src/lib/schemas.ts`: a missing title, a malformed date or an unknown status fails the build with the file and field named, instead of publishing an empty card. The schemas also normalize values (trimmed text, ISO dates, defaults), so components never handle raw YAML.

Pages are `.astro` components rendered at build time. Icons (`lucide-react`) render to plain SVG there, so they ship no JavaScript.

## Interactivity

- **Page changes** use Astro's `ClientRouter`: links swap the page without a full reload and animate the header underline between links. Links are prefetched on hover.
- **Small behaviors** live in `src/scripts/` as plain TypeScript. `site.ts` starts them on every `astro:page-load` and stops them on `astro:before-swap`, so listeners and animation frames don't pile up across page changes. Pages mark what a script acts on with `data-*` attributes (`data-decode`, `data-filter`, `data-dialog-open`).
- **Category filters** render every item in the HTML; the script only shows and hides them. The shop's product details are native `<dialog>`s.
- **The mural** is the only React: the board on the home page (`client:only`, because a contribution on its way from `/mural/enviar` lives in browser memory) and the drawing tools on `/mural/enviar` (`client:load`). Their UI primitives in `src/components/ui/` are built on Base UI.

## Dates and the daily rebuild

Upcoming events and open opportunities depend on today's date, which is computed in Belém's time zone (`today()` in `src/lib/content.ts`). Since pages are static, `.github/workflows/daily-rebuild.yml` triggers a Netlify build hook every day at midnight in Belém, so an event moves to "past" the day after it happens even without a commit.

Setup: create a build hook in Netlify (Site configuration → Build & deploy → Build hooks) and store its URL as the GitHub repository secret `NETLIFY_BUILD_HOOK`.

## Decisions

- **Astro instead of TanStack Start.** The site is content read by students; only the mural needs client-side state. Server rendering paid for a function and a CDN cache configuration to serve pages that are the same for everyone, and shipped React and the router to every visitor. A static build serves plain HTML, validates content at build time, and keeps React to the two pages that use it.
- **Static pages plus a daily rebuild instead of rendering per request.** The only data that changes without a commit is "what is today". One rebuild a day keeps date-based lists right at no runtime cost; content commits deploy right away as before.
- **Plain scripts instead of React islands for small behaviors.** Filters, the decoding titles and the backgrounds need a few event listeners each. Writing them as islands would ship React to every page.
- **Images stay in `public/images` instead of `src/assets`.** Content files point at `/images/...` paths that editors already know; `astro:assets` would require importing each image from code. The `cacc:optimize-images` integration recompresses them in `dist/` instead. Only the hero photo, which is fixed in code, uses `astro:assets` for responsive sizes.
- **Base UI instead of Radix for the remaining UI primitives.** Only five primitives remain (button, checkbox, dialog, slider, input), all inside the mural. Base UI is maintained by the team that built Radix and is where shadcn/ui is moving; its `data-*` state attributes also map directly to Tailwind variants.
- **Redirects in `public/_redirects`.** Old internal pages (`/eventos/:slug` and others) redirect with a parameter, which a static build can't express as pages; Netlify applies the file before serving.
