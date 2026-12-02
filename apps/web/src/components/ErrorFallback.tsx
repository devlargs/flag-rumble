'use client';

import { messages } from '@flag-rumble/kid-copy';
import { useEffect } from 'react';
import styles from './ErrorFallback.module.css';

const copy = messages.error;

/**
 * Friendly screen shown by the route error boundaries (issue #6) so a render error never leaves
 * a blank page. Errors are only logged locally — no remote reporting (constitution III).
 */
export function ErrorFallback({
  error,
  retry,
  body = copy.body,
  homeHref = '/',
}: {
  error: unknown;
  retry: () => void;
  body?: string;
  homeHref?: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className={styles.wrap}>
      <div className={styles.card} role="alert">
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.body}>{body}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.push} onClick={() => retry()}>
            {copy.retry}
          </button>
          {/* A full page load, so any broken in-memory state is dropped too. */}
          <a className={styles.soft} href={homeHref}>
            {copy.home}
          </a>
        </div>
      </div>
    </main>
  );
}
