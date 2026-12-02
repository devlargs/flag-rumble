'use client';

import { BattleShell } from '../../features/battle/BattleShell';
import { CreateScreen } from '../../features/battle/CreateScreen';

export default function BattlePage() {
  return (
    <BattleShell>
      <CreateScreen />
    </BattleShell>
  );
}
