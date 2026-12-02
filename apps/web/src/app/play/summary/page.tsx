'use client';

import { format, messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useSolo } from '../../../features/solo/RoundProvider';
import styles from '../../../features/solo/solo.module.css';

export default function SummaryScreen() {
  const router = useRouter();
  const { round, newRound } = useSolo();

  useEffect(() => {
    if (!round || round.phase !== 'finished') router.replace('/');
  }, [round, router]);

  if (!round || round.phase !== 'finished') return <main className={styles.screen} aria-busy="true" />;

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{format(messages.summary.title, { name: round.nickname })}</h1>
      <div className={styles.summaryStats}>
        <span data-testid="final-score">{format(messages.summary.score, { score: round.score })}</span>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.primary}
          autoFocus
          onClick={() => {
            newRound(round.nickname, round.settings);
            router.replace('/play');
          }}
        >
          {messages.ui.playAgain}
        </button>
      </div>
    </main>
  );
}
