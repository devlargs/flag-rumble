'use client';

import { useParams } from 'next/navigation';
import { BattleShell } from '../../../features/battle/BattleShell';
import { RoomScreen } from '../../../features/battle/RoomScreen';

export default function BattleRoomPage() {
  const params = useParams<{ roomId: string }>();
  return (
    <BattleShell>
      <RoomScreen roomId={params.roomId} />
    </BattleShell>
  );
}
