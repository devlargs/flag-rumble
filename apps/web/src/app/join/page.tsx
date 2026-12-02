'use client';

import { BattleShell } from '../../features/battle/BattleShell';
import { JoinScreen } from '../../features/battle/JoinScreen';

export default function JoinPage() {
  return (
    <BattleShell>
      <JoinScreen />
    </BattleShell>
  );
}
