'use client';

import { PlayScreen } from './screens/PlayScreen';
import { StartScreen } from './screens/StartScreen';
import { SummaryScreen } from './screens/SummaryScreen';
import { useSolo } from './RoundProvider';

/**
 * The solo quiz is one client-side page whose screen follows the round's phase. No server
 * navigation happens mid-game, so it keeps working with the network off (FR-023).
 */
export function SoloApp() {
  const { round } = useSolo();
  switch (round?.phase) {
    case 'created':
    case 'question':
    case 'feedback':
      return <PlayScreen key={round.id} />;
    case 'finished':
      return <SummaryScreen />;
    default:
      return <StartScreen />;
  }
}
