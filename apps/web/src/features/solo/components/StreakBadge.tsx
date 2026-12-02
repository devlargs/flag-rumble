import { format, messages } from '@flag-rumble/kid-copy';
import styles from '../solo.module.css';

/** Shown from 2 in a row; disappears quietly when a streak ends (FR-014). */
export function StreakBadge({ streak }: { streak: number }) {
  if (streak < 2) return null;
  return (
    <span className={styles.streak} data-testid="streak-badge" data-hot={streak >= 3}>
      <span className={styles.streakFlame} aria-hidden="true" />
      {format(messages.ui.streakBadge, { n: streak })}
    </span>
  );
}
