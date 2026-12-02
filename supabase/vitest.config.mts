import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const core = fileURLToPath(new URL('../tools/scripts/game-core-entry.ts', import.meta.url));
const lib = (path: string) => fileURLToPath(new URL(`../libs/${path}`, import.meta.url));

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../node_modules/.vite/supabase',
  resolve: {
    tsconfigPaths: true,
    // Edge Functions import the esbuild bundle; tests use the live library source instead.
    alias: [
      { find: /^.*\/_shared\/game-core\.js$/, replacement: core },
      { find: '@flag-rumble/game-core', replacement: lib('game-core/src/index.ts') },
      { find: '@flag-rumble/flag-data', replacement: lib('flag-data/src/index.ts') },
    ],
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
