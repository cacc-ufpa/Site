import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { optimizeImages } from "./integrations/optimize-images.ts";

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
  vite: { plugins: [tailwindcss()] },
});
