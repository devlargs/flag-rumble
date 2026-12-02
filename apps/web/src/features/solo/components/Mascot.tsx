import styles from '../solo.module.css';

export type MascotMood = 'wave' | 'cheer';

/**
 * The one character moment (design.md § Character moment): a little pear flag on a pole.
 * Waves gently at rest; cheers with a coral star burst after a right answer. Pure CSS,
 * decorative only, and still under prefers-reduced-motion.
 */
export function Mascot({ mood = 'wave', size = 'md' }: { mood?: MascotMood; size?: 'md' | 'lg' }) {
  return (
    <span className={styles.mascot} data-mood={mood} data-size={size} aria-hidden="true">
      <span className={styles.mascotPole} />
      <span className={styles.mascotCloth}>
        <span className={styles.mascotStar} />
      </span>
      {mood === 'cheer' ? (
        <>
          <span className={styles.burst} style={{ top: '-8%', left: '78%' }} />
          <span className={styles.burst} style={{ top: '30%', left: '104%', animationDelay: '90ms' }} />
          <span className={styles.burst} style={{ top: '-22%', left: '30%', animationDelay: '160ms' }} />
        </>
      ) : null}
    </span>
  );
}
