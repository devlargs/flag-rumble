import { BattleGate } from '../../src/features/battle/BattleGate';
import { CreateScreen } from '../../src/features/battle/CreateScreen';

export default function BattleCreateRoute() {
  return (
    <BattleGate>
      <CreateScreen />
    </BattleGate>
  );
}
