import { QUESTION_TIME_MS } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import styles from '../solo.module.css';

/** Countdown shown as a shrinking ring AND a number — never color alone (FR-009). */
export function TimerRing({ remainingMs }: { remainingMs: number }) {
  const seconds = Math.ceil(remainingMs / 1000);
  const fraction = Math.max(0, Math.min(1, remainingMs / QUESTION_TIME_MS));
  const r = 26;
  const circumference = 2 * Math.PI * r;
  return (
    <div
      className={styles.timer}
      role="timer"
      aria-label={format(messages.ui.secondsLeft, { seconds })}
      data-testid="timer"
    >
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} className={styles.timerTrack} />
        <circle
          cx="32"
          cy="32"
          r={r}
          className={styles.timerArc}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          transform="rotate(-90 32 32)"
        />
      </svg>
      <span className={styles.timerNumber} aria-hidden="true">
        {seconds}
      </span>
    </div>
  );
}
