import { BattleGate } from '../../src/features/battle/BattleGate';
import { JoinScreen } from '../../src/features/battle/JoinScreen';

export default function JoinRoute() {
  return (
    <BattleGate>
      <JoinScreen />
    </BattleGate>
  );
}
