import styles from '../solo.module.css';

/**
 * The coral moment: big cheer card with star bursts for streak milestones and perfect rounds.
 * Visual only (the words are in the feedback status line). No flashing; stars fire once.
 */
export function Celebration({ text }: { text: string }) {
  return (
    <div className={styles.celebration} aria-hidden="true" data-testid="celebration">
      <div className={styles.celebrationCard}>
        {text}
        <span className={styles.burst} style={{ top: '-18px', left: '-14px' }} />
        <span className={styles.burst} style={{ top: '-24px', right: '8%', animationDelay: '80ms' }} />
        <span className={styles.burst} style={{ bottom: '-20px', left: '38%', animationDelay: '150ms' }} />
      </div>
    </div>
  );
}
