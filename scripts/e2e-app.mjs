#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/**
 * Сервер приложения для e2e: собирает лендинг с BACKEND_API на мок и запускает server.mjs.
 *
 * BACKEND_API — публичная переменная astro:env контекста server, её значение вшивается
 * в сборку (проверено по dist/server). Поэтому адрес мока задаётся на шаге сборки,
 * а не рантайма; секрет BACKEND_API_KEY читается в рантайме и передаётся серверу.
 * Прод-сборка этим скриптом не пользуется: dist остаётся обычным артефактом сборки.
 *
 * Запускается webServer'ом Playwright: PORT, HOST, BACKEND_API, BACKEND_API_KEY,
 * SITE_URL приходят переменными окружения (адреса — из tests/e2e/config.ts).
 */

const root = fileURLToPath(new URL('..', import.meta.url));
const SITE_URL = process.env['SITE_URL'] || 'https://aicraft.agency';
const BACKEND_API = process.env['BACKEND_API'];
const PORT = process.env['PORT'] || '4630';
const HOST = process.env['HOST'] || '127.0.0.1';

if (!BACKEND_API) {
  console.error('[e2e-app] задайте BACKEND_API — адрес мока');
  process.exit(1);
}

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(' ')} завершился с кодом ${code}`));
    });
  });
}

async function main() {
  const buildEnv = {
    ...process.env,
    SITE_URL,
    BACKEND_API,
  };
  if (!process.env['E2E_SKIP_BUILD']) {
    console.log(`[e2e-app] сборка с BACKEND_API=${BACKEND_API}`);
    await run('pnpm', ['build'], buildEnv);
  }

  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: root,
    env: { ...process.env, PORT, HOST, SITE_URL },
    stdio: 'inherit',
  });

  const stop = () => child.kill('SIGTERM');
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, stop);
  child.on('exit', (code) => process.exit(code ?? 0));
}

main().catch((error) => {
  console.error(`[e2e-app] ${error instanceof Error ? error.message : 'ошибка запуска'}`);
  process.exit(1);
});
