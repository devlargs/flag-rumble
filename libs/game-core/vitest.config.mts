import { defineConfig } from 'vitest/config';

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/libs/game-core',
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    name: 'game-core',
    watch: false,
    globals: true,
    environment: 'node',
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../../coverage/libs/game-core',
      provider: 'v8' as const,
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/__tests__/**', 'src/index.ts', 'src/round/types.ts'],
      // Constitution VII: the shared game rules stay thoroughly tested.
      thresholds: { lines: 90, branches: 90, functions: 90, statements: 90 },
    }
  },
}));
