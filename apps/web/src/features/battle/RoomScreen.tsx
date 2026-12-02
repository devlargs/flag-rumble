'use client';

import { messages } from '@flag-rumble/kid-copy';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { BattleScreen } from './BattleScreen';
import { errorText } from './errors';
import { ResultsScreen } from './ResultsScreen';
import { useBattle, useCurrentUser } from './useBattle';
import { WaitingRoom } from './WaitingRoom';
import styles from './battle.module.css';

/** `/battle/[roomId]`: shows the waiting room, the battle or the results by room status. */
export function RoomScreen({ roomId }: { roomId: string }) {
  const { runtime, state } = useBattle();
  const { user } = useCurrentUser(runtime);
  const router = useRouter();

  useEffect(() => {
    if (!runtime) return;
    void runtime.store.loadRoom(roomId);
    return () => runtime.store.dispose();
  }, [runtime, roomId]);

  if (!runtime) return null;
  const leave = () => {
    void runtime.store.leave();
    router.push('/');
  };
  const snap = state.snapshot;

  if (!snap || snap.roomId !== roomId) {
    if (state.status === 'error') {
      return (
        <main className={`${styles.screen} ${styles.narrow}`}>
          <div className={styles.notice} role="alert">
            <p>{errorText(state.error === 'NOT_MEMBER' ? 'NOT_FOUND' : state.error)}</p>
          </div>
          <Link href="/join" className={styles.primary}>
            {messages.battle.home.join}
          </Link>
        </main>
      );
    }
    return <main className={styles.screen} aria-busy="true" />;
  }

  const result = snap.battle?.result;
  if (result) return <ResultsScreen runtime={runtime} state={state} user={user} onLeave={() => void runtime.store.leave()} />;

  if (snap.status === 'closed') {
    const text = snap.closedReason === 'cancelled' ? messages.battle.cancelled : messages.battle.closed;
    return (
      <main className={`${styles.screen} ${styles.narrow}`}>
        <div className={styles.notice} role="alert">
          <span className={styles.noticeIcon} aria-hidden="true">
            🚪
          </span>
          <p>{text}</p>
        </div>
        <div className={styles.row}>
          <Link href="/join" className={styles.primary} onClick={() => runtime.store.reset()}>
            {messages.battle.home.join}
          </Link>
          <Link href="/battle" className={styles.secondary} onClick={() => runtime.store.reset()}>
            {messages.battle.rematch.newBattle}
          </Link>
        </div>
      </main>
    );
  }

  if (snap.status === 'playing' && snap.battle) return <BattleScreen runtime={runtime} state={state} onLeave={leave} />;
  return <WaitingRoom runtime={runtime} state={state} onLeave={leave} />;
}
