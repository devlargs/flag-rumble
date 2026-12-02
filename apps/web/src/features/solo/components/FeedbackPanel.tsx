import type { FeedbackKind } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import styles from '../solo.module.css';

interface FeedbackPanelProps {
  kind: FeedbackKind;
  line: string;
  points: number;
  /** Streak cheer, e.g. "3 in a row! 🔥" (also read by screen readers). */
  cheer?: string | null;
  onNext: () => void;
}

/** Friendly result + correct country, announced politely to screen readers (FR-015–FR-017). */
export function FeedbackPanel({ kind, line, points, cheer = null, onNext }: FeedbackPanelProps) {
  const correct = kind === 'correct';
  return (
    <div className={styles.feedback} data-kind={kind}>
      <p role="status" aria-live="polite" className={styles.feedbackLine}>
        <span aria-hidden="true" className={styles.feedbackIcon}>
          {correct ? '⭐' : '💡'}
        </span>{' '}
        {line}
        {correct && points > 0 ? <span className={styles.points}> +{points}</span> : null}
        {cheer ? <span className={styles.cheer}> {cheer}</span> : null}
      </p>
      <button type="button" className={styles.primary} onClick={onNext} autoFocus>
        {messages.ui.next} →
      </button>
    </div>
  );
}
