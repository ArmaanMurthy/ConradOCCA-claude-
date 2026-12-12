import { defineConfig } from 'astro/config';

// Static output. `site` and `base` are set from the environment at deploy time,
// so the same code works on a custom domain, GitHub Pages or a local preview.
export default defineConfig({
  site: process.env.SITE_URL || 'https://example.invalid',
  base: process.env.BASE_PATH || '/',
  output: 'static',
  build: { inlineStylesheets: 'auto' },
  vite: { build: { chunkSizeWarningLimit: 700 } },
});
