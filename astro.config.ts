import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { optimizeImages } from "./integrations/optimize-images.ts";

export default defineConfig({
  site: "https://ufpacacc.com",
  // Pages build to `eventos.html` and links carry no trailing slash, so every URL stays as it was (`/eventos`).
  build: { format: "file" },
  trailingSlash: "never",
  // Starts fetching a page when its link is hovered or touched, so it's usually ready by the time the click lands.
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  integrations: [
    react(),
    sitemap({ filter: (page) => !page.includes("/mural/enviar") }),
    optimizeImages(),
  ],
  vite: { plugins: [tailwindcss()] },
});
