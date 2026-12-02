'use client';

import { ErrorFallback } from '../components/ErrorFallback';
import './global.css';

/** Replaces the root layout when it (or RoundProvider) throws, so it brings its own <html>. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>Flag Rumble</title>
        <ErrorFallback error={error} retry={retry} />
      </body>
    </html>
  );
}
