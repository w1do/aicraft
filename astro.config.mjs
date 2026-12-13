import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';

const configuredSite = process.env.SITE_URL || loadEnv(process.env.NODE_ENV || 'development', process.cwd(), 'SITE_URL').SITE_URL;
const isBuild = process.argv.includes('build');
if (!configuredSite && isBuild) {
  throw new Error('Set SITE_URL to the public site origin before building.');
}
const siteUrl = new URL(configuredSite || 'http://localhost:4321');
if (!['http:', 'https:'].includes(siteUrl.protocol) || siteUrl.username || siteUrl.password || siteUrl.pathname !== '/' || siteUrl.search || siteUrl.hash) {
  throw new Error('SITE_URL must be an HTTP(S) origin without credentials, path, query or fragment.');
}

export default defineConfig({
  site: siteUrl.origin,
  server: {
    host: '0.0.0.0',
  },
  env: {
    schema: {
      BACKEND_API: envField.string({ context: 'server', access: 'public', default: 'https://backend.w1do.ru' }),
      BACKEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      SITE_URL: envField.string({ context: 'server', access: 'public' }),
      REVALIDATE_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      PANEL_URL: envField.string({ context: 'server', access: 'public', default: 'https://assist.w1do.ru' }),
      INDEXNOW_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      SITE_NOINDEX: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  output: 'server',
  adapter: node({
    mode: 'middleware',
  }),
  trailingSlash: 'ignore',
  integrations: [react()],
  build: {
    assets: '_astro',
    inlineStylesheets: 'always',
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: { '~': fileURLToPath(new URL('./src', import.meta.url)) },
    },
  },
});
