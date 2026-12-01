import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const movedTo = (to: string) => ({ redirect: { to, status: 301 } });

// Declared apart from defineConfig: its type lists only a few nitro keys, but it forwards every key to nitro().
const nitro = {
  preset: "netlify",
  // Pages that no longer exist keep answering, so shared links and search results land on their new home.
  // Nitro applies these in the server function and also writes them to Netlify's _redirects.
  routeRules: {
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
});
