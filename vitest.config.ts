import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Острова — React 19: JSX собираем автоматическим рантаймом, как в сборке Astro.
  esbuild: { jsx: 'automatic', jsxImportSource: 'react' },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    restoreMocks: true,
  },
});
