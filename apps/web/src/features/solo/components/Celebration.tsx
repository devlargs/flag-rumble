import styles from '../solo.module.css';

const COLORS = ['#f59e0b', '#1d4ed8', '#15803d', '#7c3aed', '#db2777'];

/**
 * Big cheer for streak milestones and perfect rounds. Purely visual (the words are also in the
 * feedback status line for screen readers). Confetti is hidden under prefers-reduced-motion and
 * never flashes (constitution VI).
 */
export function Celebration({ text }: { text: string }) {
  return (
    <div className={styles.celebration} aria-hidden="true" data-testid="celebration">
      {Array.from({ length: 24 }, (_, i) => (
        <span
          key={i}
          className={styles.confetti}
          style={{
            left: `${(i * 37) % 100}%`,
            background: COLORS[i % COLORS.length],
            animationDelay: `${(i % 6) * 80}ms`,
          }}
        />
      ))}
      <div className={styles.celebrationCard}>{text}</div>
    </div>
  );
}
