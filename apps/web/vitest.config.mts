import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { join } from 'node:path';

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/web',
  resolve: {
    alias: {
      '@flag-rumble/game-core': join(import.meta.dirname, '../.././libs/game-core/src/index.ts'),
      '@flag-rumble/flag-data': join(import.meta.dirname, '../.././libs/flag-data/src/index.ts'),
      '@flag-rumble/kid-copy': join(import.meta.dirname, '../.././libs/kid-copy/src/index.ts'),
    },
  },
  plugins: [react()],
  test: {
    name: 'web',
    watch: false,
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['{src,app,pages,specs}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../../coverage/apps/web',
      provider: 'v8' as const,
    }
  },
}));
