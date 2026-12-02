'use client';

import { useParams } from 'next/navigation';
import { BattleShell } from '../../../features/battle/BattleShell';
import { JoinScreen } from '../../../features/battle/JoinScreen';

/** Share links land here and pre-fill the code (FR-002a). */
export default function JoinCodePage() {
  const params = useParams<{ code: string }>();
  return (
    <BattleShell>
      <JoinScreen initialCode={decodeURIComponent(params.code ?? '')} />
    </BattleShell>
  );
}
