'use client';

import { AccountScreen } from '../../features/account/AccountScreen';
import { BattleShell } from '../../features/battle/BattleShell';

export default function AccountPage() {
  return (
    <BattleShell>
      <AccountScreen />
    </BattleShell>
  );
}
