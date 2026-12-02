import { AccountScreen } from '../../src/features/account/AccountScreen';
import { BattleGate } from '../../src/features/battle/BattleGate';

export default function AccountRoute() {
  return (
    <BattleGate>
      <AccountScreen />
    </BattleGate>
  );
}
