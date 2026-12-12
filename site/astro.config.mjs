// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// The home page is prerendered (zero KV reads per visit).
// Only /api/* runs on the Worker.
export default defineConfig({
  output: 'server',
  adapter: cloudflare(),
  site: 'https://2.inled.es',
  // The site has no sessions; this keeps the adapter from injecting a KV binding.
  session: { driver: 'memory' },
});
