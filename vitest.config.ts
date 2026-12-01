/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

// Reuses the site's own Vite setup (aliases, React), so tests import modules exactly as the pages do.
export default getViteConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["{src,scripts}/**/*.test.ts"],
  },
});
