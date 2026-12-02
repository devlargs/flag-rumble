import { useLocalSearchParams } from 'expo-router';
import { BattleGate } from '../../src/features/battle/BattleGate';
import { JoinScreen } from '../../src/features/battle/JoinScreen';

/** Opened by share links: https://<site>/join/<CODE> or flagrumble://join/<CODE> (FR-002a). */
export default function JoinCodeRoute() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return (
    <BattleGate>
      <JoinScreen initialCode={String(code ?? '')} />
    </BattleGate>
  );
}
