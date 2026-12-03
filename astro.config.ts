import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField } from "astro/config";
import { optimizeImages } from "./integrations/optimize-images.ts";

/**
 * Chave de teste do Google: a verificação sempre passa e o widget avisa que é de teste. Serve ao desenvolvimento e ao
 * CI, onde não há Netlify Forms para conferir o token.
 */
const RECAPTCHA_TEST_SITE_KEY = "6LeIxAcTAAAAAJcZVRqyHh4ljxXBZaHUW2JnKZ6P";

export default defineConfig({
  site: "https://ufpacacc.com",
  // As páginas são geradas como `eventos.html` e os links não têm barra no final, então toda URL continua como era
  // (`/eventos`).
  build: { format: "file" },
  trailingSlash: "never",
  // Começa a buscar uma página quando o cursor passa sobre o link ou ele é tocado, então ela costuma estar pronta
  // quando o clique acontece.
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  integrations: [
    react(),
    sitemap({ filter: (page) => !page.includes("/mural/enviar") }),
    optimizeImages(),
  ],
  env: {
    schema: {
      // Obrigatória nos builds do Netlify (que definem NETLIFY), para que um deploy sem a chave falhe em vez de publicar
      // um formulário cujos envios o Netlify recusaria todos.
      SITE_RECAPTCHA_KEY: envField.string({
        context: "client",
        access: "public",
        ...(process.env.NETLIFY ? {} : { default: RECAPTCHA_TEST_SITE_KEY }),
      }),
    },
  },
  vite: { plugins: [tailwindcss()] },
});
