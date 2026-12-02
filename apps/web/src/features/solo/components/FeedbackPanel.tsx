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

/**
 * Friendly result + the correct country (FR-015–FR-017). Right = mint card with a ✓ mark;
 * anything else = cyan "learn it" card with a lightbulb-dot mark. Never red, never a cross.
 */
export function FeedbackPanel({ kind, line, points, cheer = null, onNext }: FeedbackPanelProps) {
  const correct = kind === 'correct';
  return (
    <div className={styles.feedback} data-kind={kind}>
      <span className={styles.feedbackMark} data-kind={correct ? 'right' : 'learn'} aria-hidden="true">
        {correct ? '✓' : ''}
      </span>
      <p role="status" aria-live="polite" className={styles.feedbackLine}>
        {line}
        {correct && points > 0 ? <span className={styles.points}> +{points}</span> : null}
        {cheer ? <span className={styles.cheer}>{cheer}</span> : null}
      </p>
      <button type="button" className={styles.push} onClick={onNext} autoFocus>
        {messages.ui.next} <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
