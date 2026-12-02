import { getCountry } from '@flag-rumble/flag-data';
import { summary } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import type { CSSProperties } from 'react';
import { Flag } from '../../../components/Flag';
import { Celebration } from '../components/Celebration';
import { Mascot } from '../components/Mascot';
import { ProgressDots } from '../components/ProgressDots';
import { useSolo } from '../RoundProvider';
import styles from '../solo.module.css';

/** Stat-Led: the child's real score is the giant figure, always paired with words. */
export function SummaryScreen() {
  const { round, newRound, clear } = useSolo();
  const result = round ? summary(round) : null;

  if (!round || !result) return <main className={styles.screen} aria-busy="true" />;

  const message = result.perfect
    ? messages.summary.perfect
    : result.correctCount === 0
      ? messages.summary.zero
      : messages.summary.some;

  return (
    <main className={`${styles.screen} ${styles.summary}`}>
      {result.perfect ? <Celebration text={messages.summary.perfectShort} /> : null}

      <h1 className={styles.summaryTitle}>{format(messages.summary.title, { name: result.nickname })}</h1>

      <section className={styles.scoreBlock} aria-label={messages.ui.youScored}>
        <p className={styles.figure} data-testid="final-score">
          <span
            className={styles.figureCount}
            style={{ '--score': result.score } as CSSProperties}
            aria-hidden="true"
          />
          <span className="visually-hidden">{result.score}</span> <span className={styles.figureUnit}>{messages.summary.pointsWord}</span>
        </p>
        <div className={styles.scoreSide}>
          <p className={styles.correctCount} data-testid="correct-count">
            {format(messages.summary.correct, { correct: result.correctCount, total: result.total })}
          </p>
          <ProgressDots questions={round.questions} current={null} />
          <p className={styles.summaryMessage} data-testid="summary-message">
            {message}
          </p>
        </div>
        <div className={styles.summaryMascot}>
          <Mascot size="lg" mood={result.perfect ? 'cheer' : 'wave'} />
        </div>
      </section>

      {result.missed.length > 0 ? (
        <section aria-labelledby="learn-title" className={styles.learn}>
          <h2 id="learn-title" className={styles.learnTitle}>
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
        <button type="button" className={styles.push} autoFocus onClick={() => newRound(round.nickname, round.settings)}>
          {messages.ui.playAgain}
        </button>
        <button type="button" className={styles.soft} onClick={clear}>
          {messages.ui.changeSettings}
        </button>
      </div>
    </main>
  );
}
