import { Flag } from '../../../components/Flag';
import styles from '../solo.module.css';
import { Mascot } from './Mascot';

const STACK = ['BR', 'JP', 'KE'] as const;

/** Start-screen art: three real bundled flags, tilted like dropped cards, plus the mascot. */
export function FlagStack() {
  return (
    <div className={styles.flagStack} aria-hidden="true">
      {STACK.map((code, i) => (
        <div key={code} className={styles.stackCard} data-i={i}>
          <Flag code={code} label="" size="small" />
        </div>
      ))}
      <div className={styles.stackMascot}>
        <Mascot size="lg" />
      </div>
    </div>
  );
}
