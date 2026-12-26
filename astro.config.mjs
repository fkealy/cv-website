// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // Not the usual _astro: Cloudflare and some phones had kept a web page under a
  // script's address there, for a year, and only a new address gets past that.
  build: { assets: '_site' },
  // /extra was the old name for the concepts page; keep inbound links working.
  redirects: {
    '/extra': '/concepts',
  },
});
