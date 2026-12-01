import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { markdownContent } from "./plugins/markdown-content.ts";
import { optimizeImages } from "./plugins/optimize-images.ts";

const movedTo = (to: string) => ({ redirect: { to, status: 301 } });

// Declared apart from defineConfig: its type lists only a few nitro keys, but it forwards every key to nitro().
const nitro = {
  preset: "netlify",
  // Pages that no longer exist keep answering, so shared links and search results land on their new home.
  // Nitro applies these in the server function and also writes them to Netlify's _redirects.
  routeRules: {
    // Pages are rendered from content in the repo, so Netlify's CDN can keep the HTML instead of waking the function on
    // every visit; each deploy clears it. Events and opportunities still depend on today's date, so the copy refreshes
    // hourly and a stale one is served for at most a day. Nitro's `isr` rule would allow a year of staleness.
    "/**": {
      headers: {
        "netlify-cdn-cache-control":
          "public, durable, max-age=3600, stale-while-revalidate=86400",
      },
    },
    "/acervo": movedTo("/vida-academica"),
    "/manuais": movedTo("/vida-academica"),
    "/vida-academica/disciplinas": movedTo("/vida-academica"),
    "/vida-academica/disciplinas/:slug": movedTo("/vida-academica"),
    "/eventos/:slug": movedTo("/eventos"),
    "/projetos/:slug": movedTo("/projetos"),
    "/oportunidades/:slug": movedTo("/oportunidades"),
  },
};

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  nitro,
  plugins: [markdownContent(), optimizeImages()],
});
