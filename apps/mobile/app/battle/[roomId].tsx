import { useLocalSearchParams } from 'expo-router';
import { BattleGate } from '../../src/features/battle/BattleGate';
import { RoomScreen } from '../../src/features/battle/RoomScreen';

export default function BattleRoomRoute() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  return (
    <BattleGate>
      <RoomScreen roomId={String(roomId)} />
    </BattleGate>
  );
}
