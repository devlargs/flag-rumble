import { createSerwistRoute } from '@serwist/turbopack';

// Default globs precache .next/static and public/ (incl. all flags). Also precache every route so it works fully offline (FR-023, constitution V).
const revision = process.env['NEXT_PUBLIC_BUILD_ID'] ?? crypto.randomUUID();

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: 'src/app/sw.ts',
  useNativeEsbuild: true,
  additionalPrecacheEntries: ['/', '/play', '/play/summary'].map((url) => ({ url, revision })),
});
