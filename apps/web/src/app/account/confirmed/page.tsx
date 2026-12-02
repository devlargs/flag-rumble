'use client';

import { messages } from '@flag-rumble/kid-copy';
import Link from 'next/link';
import { BattleShell } from '../../../features/battle/BattleShell';
import { useBattle, useCurrentUser } from '../../../features/battle/useBattle';
import styles from '../../../features/battle/battle.module.css';

/** Landing page for the confirmation email link (FR-001d). The session is picked up from the URL. */
function Confirmed() {
  const { runtime } = useBattle();
  const { user, loading } = useCurrentUser(runtime);
  return (
    <main className={`${styles.screen} ${styles.narrow}`} aria-busy={loading}>
      {!loading ? (
        <div className={styles.notice} role="status">
          <span className={styles.noticeIcon} aria-hidden="true">
            {user?.emailConfirmed ? '✅' : '✉️'}
          </span>
          <p>{user?.emailConfirmed ? messages.account.confirm.done : messages.account.confirm.banner}</p>
        </div>
      ) : null}
      <div className={styles.row}>
        <Link href="/battle" className={styles.primary}>
          {messages.battle.home.create}
        </Link>
        <Link href="/account" className={styles.secondary}>
          {messages.account.title}
        </Link>
      </div>
    </main>
  );
}

export default function ConfirmedPage() {
  return (
    <BattleShell>
      <Confirmed />
    </BattleShell>
  );
}
