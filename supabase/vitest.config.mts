import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const core = fileURLToPath(new URL('../libs/game-core/src/index.ts', import.meta.url));

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../node_modules/.vite/supabase',
  resolve: {
    tsconfigPaths: true,
    // Edge Functions import the esbuild bundle; tests use the live library source instead.
    alias: [{ find: /^.*\/_shared\/game-core\.js$/, replacement: core }],
  },
  test: {
    name: 'supabase',
    watch: false,
    passWithNoTests: true,
    globals: true,
    environment: 'node',
    include: ['functions/**/*.test.ts'],
    reporters: ['default'],
  },
}));
