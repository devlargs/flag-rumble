import type { Question } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import styles from '../solo.module.css';

/**
 * Ten little stops for the round. Right = mint with ✓, to-learn = cyan ring with a dot,
 * now = big pear dot. Each also has words for screen readers (never colour alone).
 */
export function ProgressDots({ questions, current }: { questions: readonly Question[]; current: number | null }) {
  return (
    <ol className={styles.dots} aria-label={messages.ui.progressLabel}>
      {questions.map((q, i) => {
        const n = i + 1;
        const state = q.result ? (q.result.correct ? 'right' : 'learn') : i === current ? 'now' : 'later';
        const label =
          state === 'right'
            ? format(messages.ui.progressDone, { n, result: messages.ui.progressRight })
            : state === 'learn'
              ? format(messages.ui.progressDone, { n, result: messages.ui.progressLearn })
              : state === 'now'
                ? format(messages.ui.progressNow, { n })
                : format(messages.ui.progressLater, { n });
        return (
          <li key={q.index} className={styles.dot} data-state={state}>
            <span aria-hidden="true">{state === 'right' ? '✓' : ''}</span>
            <span className="visually-hidden">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
