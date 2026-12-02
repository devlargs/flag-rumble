import { messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator } from 'react-native';
import { colors } from '../../theme/tokens';
import { Screen } from '../solo/Screen';
import { PrimaryButton, SecondaryButton } from '../solo/ui';
import { BattleScreen } from './BattleScreen';
import { errorText } from './errors';
import { Notice } from './kit';
import { ResultsScreen } from './ResultsScreen';
import { useBattle, useCurrentUser } from './useBattle';
import { WaitingRoom } from './WaitingRoom';

/** `battle/[roomId]`: waiting room, battle or results by room status. */
export function RoomScreen({ roomId }: { roomId: string }) {
  const { runtime, state } = useBattle();
  const { user } = useCurrentUser(runtime);
  const router = useRouter();

  useEffect(() => {
    if (!runtime) return;
    void runtime.store.loadRoom(roomId);
    return () => runtime.store.dispose();
  }, [runtime, roomId]);

  if (!runtime) return null;
  const goHome = () => {
    void runtime.store.leave();
    router.replace('/');
  };
  const snap = state.snapshot;
  if (!snap || snap.roomId !== roomId) {
    if (state.status === 'error') {
      return (
        <Screen>
          <Notice icon="🔎" text={errorText(state.error === 'NOT_MEMBER' ? 'NOT_FOUND' : state.error) ?? ''} />
          <PrimaryButton label={messages.battle.home.join} onPress={() => router.replace('/join')} />
        </Screen>
      );
    }
    return (
      <Screen>
        <ActivityIndicator color={colors.ink} />
      </Screen>
    );
  }

  if (snap.battle?.result) {
    return (
      <ResultsScreen
        runtime={runtime}
        state={state}
        user={user}
        onHome={goHome}
        onNewBattle={() => {
          void runtime.store.leave();
          router.replace('/battle');
        }}
      />
    );
  }
  if (snap.status === 'closed') {
    return (
      <Screen testID="battle-closed">
        <Notice icon="🚪" text={snap.closedReason === 'cancelled' ? messages.battle.cancelled : messages.battle.closed} />
        <PrimaryButton
          label={messages.battle.home.join}
          onPress={() => {
            runtime.store.reset();
            router.replace('/join');
          }}
        />
        <SecondaryButton
          label={messages.battle.rematch.newBattle}
          onPress={() => {
            runtime.store.reset();
            router.replace('/battle');
          }}
        />
      </Screen>
    );
  }
  if (snap.status === 'playing' && snap.battle) return <BattleScreen runtime={runtime} state={state} onLeave={goHome} />;
  return <WaitingRoom runtime={runtime} state={state} onLeave={goHome} />;
}
