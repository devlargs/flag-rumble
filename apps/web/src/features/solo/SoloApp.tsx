'use client';

import { TopBar } from './components/TopBar';
import { useSolo } from './RoundProvider';
import { PlayScreen } from './screens/PlayScreen';
import { StartScreen } from './screens/StartScreen';
import { SummaryScreen } from './screens/SummaryScreen';
import styles from './solo.module.css';

/**
 * The solo quiz is one client-side page whose screen follows the round's phase. No server
 * navigation happens mid-game, so it keeps working with the network off (FR-023).
 */
export function SoloApp() {
  const { round } = useSolo();
  let screen;
  switch (round?.phase) {
    case 'created':
    case 'question':
    case 'feedback':
      screen = <PlayScreen key={round.id} />;
      break;
    case 'finished':
      screen = <SummaryScreen />;
      break;
    default:
      screen = <StartScreen />;
  }
  return (
    <div className={styles.app}>
      <TopBar />
      {screen}
    </div>
  );
}
