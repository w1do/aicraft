// @ts-check
import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';

const configuredSite = process.env.SITE_URL || loadEnv(process.env.NODE_ENV || 'development', process.cwd(), 'SITE_URL').SITE_URL;
// Адрес сайта вшивается в сборку (canonical, sitemap, hreflang), поэтому без него не собираем.
const isBuild = process.argv.includes('build');
if (!configuredSite && isBuild) {
  throw new Error('Set SITE_URL to the public site origin before building.');
}
const siteUrl = new URL(configuredSite || 'http://localhost:4321');
if (!['http:', 'https:'].includes(siteUrl.protocol) || siteUrl.username || siteUrl.password || siteUrl.pathname !== '/' || siteUrl.search || siteUrl.hash) {
  throw new Error('SITE_URL must be an HTTP(S) origin without credentials, path, query or fragment.');
}

// https://astro.build/config
export default defineConfig({
  site: siteUrl.origin,
  server: {
    host: '0.0.0.0',
  },
  env: {
    schema: {
      // Адрес платформы: читается в рантайме, не вшивается в сборку.
      BACKEND_API: envField.string({ context: 'server', access: 'public', default: 'https://backend.w1do.ru' }),
      // Публичный ключ проекта (pk_…). Необязателен на сборке: образ собирается
      // без секретов, отсутствие ключа в рантайме даёт ApiError 503.
      BACKEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Публичный адрес лендинга. Обязателен: без него canonical, sitemap и hreflang неверны.
      SITE_URL: envField.string({ context: 'server', access: 'public' }),
      // Секрет вебхука ревалидации CMS. Пусто — эндпоинт закрыт (401 на любой запрос).
      REVALIDATE_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Панель, куда уходит посетитель после регистрации.
      PANEL_URL: envField.string({ context: 'server', access: 'public', default: 'https://assist.w1do.ru' }),
      INDEXNOW_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  output: 'server',
  adapter: node({
    // Свой сервер (server.mjs) отдаёт статику с долгим кешем и Range, SSR — через handler.
    mode: 'middleware',
  }),
  // Нормализацию слэшей делает server.mjs: Astro не должен строить лишний редирект.
  trailingSlash: 'ignore',
  integrations: [react()],
  build: {
    assets: '_astro',
    inlineStylesheets: 'always',
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      // Короткий импорт ~/… — тот же, что в tsconfig paths: его ждут шаблоны и тесты.
      alias: { '~': fileURLToPath(new URL('./src', import.meta.url)) },
    },
  },
});
