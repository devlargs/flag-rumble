'use client';

import { messages } from '@flag-rumble/kid-copy';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { battleConfig, isOnline } from '../../platform/battle';
import styles from './battle.module.css';

/** Battles are online-only: without internet (or config) show a friendly message (FR-033). */
export function BattleGate({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(isOnline());
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  if (battleConfig.available && online) return <>{children}</>;
  return <OfflineNotice />;
}

export function OfflineNotice() {
  return (
    <main className={styles.screen}>
      <div className={styles.notice} role="status">
        <span className={styles.noticeIcon} aria-hidden="true">
          📡
        </span>
        <p>{messages.battle.offline}</p>
      </div>
      <Link href="/" className={styles.primary}>
        {messages.battle.playSolo}
      </Link>
    </main>
  );
}
