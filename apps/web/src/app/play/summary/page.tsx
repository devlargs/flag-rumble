'use client';

import { getCountry } from '@flag-rumble/flag-data';
import { summary } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Flag } from '../../../components/Flag';
import { Celebration } from '../../../features/solo/components/Celebration';
import { useSolo } from '../../../features/solo/RoundProvider';
import styles from '../../../features/solo/solo.module.css';

export default function SummaryScreen() {
  const router = useRouter();
  const { round, newRound } = useSolo();
  const result = round ? summary(round) : null;

  // No finished round: a new one just started (Play again) → /play; nothing to show → start.
  useEffect(() => {
    if (!round || round.phase === 'abandoned') router.replace('/');
    else if (round.phase !== 'finished') router.replace('/play');
  }, [round, router]);

  if (!round || !result) return <main className={styles.screen} aria-busy="true" />;

  const message = result.perfect
    ? messages.summary.perfect
    : result.correctCount === 0
      ? messages.summary.zero
      : messages.summary.some;

  return (
    <main className={styles.screen}>
      {result.perfect ? <Celebration text="🏆" /> : null}
      <h1 className={styles.title}>{format(messages.summary.title, { name: result.nickname })}</h1>

      <section className={styles.summaryStats} aria-label="Results">
        <span data-testid="final-score">{format(messages.summary.score, { score: result.score })}</span>
        <span data-testid="correct-count">
          {format(messages.summary.correct, { correct: result.correctCount, total: result.total })}
        </span>
        <span className={styles.hint} data-testid="summary-message">
          {result.perfect ? '🏆 ' : '🌟 '}
          {message}
        </span>
      </section>

      {result.missed.length > 0 ? (
        <section aria-labelledby="learn-title">
          <h2 id="learn-title" className={styles.label} style={{ textAlign: 'center' }}>
            {messages.summary.learnTitle}
          </h2>
          <ul className={styles.learnGrid} data-testid="missed-list">
            {result.missed.map((code) => {
              const name = getCountry(code).name;
              return (
                <li key={code} className={styles.learnItem} data-country={code}>
                  <Flag code={code} label={`Flag of ${name}`} size="small" />
                  <span>{name}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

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
        <button type="button" className={styles.secondary} onClick={() => router.replace('/')}>
          {messages.ui.changeSettings}
        </button>
      </div>
    </main>
  );
}
