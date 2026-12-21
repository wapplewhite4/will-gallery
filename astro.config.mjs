import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

export default defineConfig({
  // Must match the live domain: used for canonical URLs, Open Graph tags and the sitemap.
  site: "https://www.willapplewhite.com",
  devToolbar: {
    enabled: false,
  },
  integrations: [
    sitemap({
      // The archived exhibition page is kept out of the sitemap. If you reopen it
      // (isOpen: true in src/data/exhibition.ts), delete this filter.
      filter: (page) => !page.includes("/exhibition"),
    }),
  ],
  prefetch: true,
  vite: {
    ssr: {
      noExternal: ["smartypants"],
    },
  },
});
