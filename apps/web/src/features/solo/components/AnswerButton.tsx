import { messages } from '@flag-rumble/kid-copy';
import styles from '../solo.module.css';

export type AnswerState = 'idle' | 'correct' | 'answer' | 'picked' | 'other';

interface AnswerButtonProps {
  label: string;
  code: string;
  state: AnswerState;
  disabled: boolean;
  onPick: (code: string) => void;
}

/**
 * Large answer button (≥64px). After an answer the result is shown with an icon and words,
 * not color alone (FR-016). A wrong pick only gets a neutral outline — no red X (FR-017).
 */
export function AnswerButton({ label, code, state, disabled, onPick }: AnswerButtonProps) {
  const badge =
    state === 'correct'
      ? `✓ ${messages.ui.correctBadge}`
      : state === 'answer'
        ? `✓ ${messages.ui.answerBadge}`
        : null;
  return (
    <button
      type="button"
      className={styles.answer}
      data-state={state}
      data-country={code}
      disabled={disabled}
      aria-disabled={disabled}
      onClick={() => onPick(code)}
    >
      <span className={styles.answerLabel}>{label}</span>
      {badge ? <span className={styles.answerBadge}>{badge}</span> : null}
    </button>
  );
}
