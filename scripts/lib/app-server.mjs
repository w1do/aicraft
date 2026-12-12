import { spawn } from 'node:child_process';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const DETACHED = process.platform !== 'win32';
const children = [];

export function spawnChild(command, args, env) {
  const child = spawn(command, args, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'inherit', 'inherit'],
    detached: DETACHED,
    shell: process.platform === 'win32',
  });
  children.push(child);
  return child;
}

export function killTree(child, signal) {
  if (!child || child.killed) return;
  try {
    if (DETACHED && child.pid) process.kill(-child.pid, signal);
    else child.kill(signal);
  } catch {
    child.kill(signal);
  }
}

export function stopAll() {
  for (const child of children) killTree(child, 'SIGTERM');
}

export async function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

export async function assertFree(port, label) {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', (error) => reject(new Error(`${label}: порт ${port} занят (${error.code})`)));
    probe.listen(port, '127.0.0.1', () => probe.close(() => resolve()));
  });
}

export async function waitFor(url, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`${label} не поднялся за ${Math.round(timeoutMs / 1000)} с`);
}

export async function startApp(options = {}) {
  const appPort = Number(options.appPort ?? 4612);
  const mockPort = Number(options.mockPort ?? 4611);
  const apiKey = options.apiKey ?? 'pk_e2e_mock';
  const siteUrl = options.siteUrl ?? 'https://aicraft.agency';

  await assertFree(mockPort, 'мок платформы');
  await assertFree(appPort, 'сервер приложения');

  const appOrigin = `http://127.0.0.1:${appPort}`;
  const mockOrigin = `http://127.0.0.1:${mockPort}`;

  spawnChild(process.execPath, ['tests/e2e/mock-api.mjs'], {
    PORT: String(mockPort),
    HOST: '127.0.0.1',
    E2E_API_KEY: apiKey,
  });
  await waitFor(`${mockOrigin}/healthz`, 15_000, 'мок платформы');

  spawnChild(process.execPath, ['scripts/e2e-app.mjs'], {
    PORT: String(appPort),
    HOST: '127.0.0.1',
    SITE_URL: siteUrl,
    BACKEND_API: mockOrigin,
    BACKEND_API_KEY: apiKey,
  });
  await waitFor(`${appOrigin}/healthz`, 240_000, 'сервер приложения');

  return { appOrigin, mockOrigin };
}
