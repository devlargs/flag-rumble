import { format, messages } from '@flag-rumble/kid-copy';
import styles from '../solo.module.css';

/** Shown from 2 in a row; disappears quietly when a streak ends (FR-014). */
export function StreakBadge({ streak }: { streak: number }) {
  if (streak < 2) return null;
  return (
    <span className={styles.badge} data-testid="streak-badge">
      <span aria-hidden="true">🔥</span> {format(messages.ui.streakBadge, { n: streak })}
    </span>
  );
}
