import { messages } from '@flag-rumble/kid-copy';
import { useSolo } from '../RoundProvider';
import styles from '../solo.module.css';
import { SoundSwitch } from './SettingsPickers';

/** N9 edge-aligned: wordmark left, Sound right, nothing between (design.md § Top bar). */
export function TopBar() {
  const { profile, setMuted } = useSolo();
  return (
    <header className={styles.topBar}>
      <span className={styles.wordmark}>
        <span className={styles.wordmarkMark} aria-hidden="true" />
        {messages.ui.appName}
      </span>
      <SoundSwitch muted={profile?.muted ?? false} onChange={setMuted} />
    </header>
  );
}
