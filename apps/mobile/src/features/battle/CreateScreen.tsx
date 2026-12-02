import { validateNickname } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { colors } from '../../theme/tokens';
import { useSolo } from '../solo/RoundProvider';
import { Screen } from '../solo/Screen';
import { PrimaryButton, ui } from '../solo/ui';
import { errorText } from './errors';
import { Card, NicknameInput } from './kit';
import { useBattle, useDefaultNickname } from './useBattle';

export function CreateScreen() {
  const { runtime, state } = useBattle();
  const { profile, profileLoaded } = useSolo();
  const router = useRouter();
  const initial = useDefaultNickname(runtime, profile?.nickname ?? null, profileLoaded);
  const [typed, setTyped] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nickname = typed ?? initial ?? '';
  const valid = validateNickname(nickname).ok;

  if (initial === null || !runtime) {
    return (
      <Screen>
        <ActivityIndicator color={colors.ink} />
      </Screen>
    );
  }
  const onCreate = async () => {
    setBusy(true);
    const ok = await runtime.store.createRoom(nickname);
    setBusy(false);
    const roomId = runtime.store.getState().roomId;
    if (ok && roomId) router.replace(`/battle/${roomId}`);
  };
  return (
    <Screen testID="battle-create">
      <Text style={ui.title} accessibilityRole="header">
        {messages.battle.home.create}
      </Text>
      <Card>
        <NicknameInput value={nickname} onChange={setTyped} touched={false} />
        {state.error ? <Text style={ui.error}>{errorText(state.error)}</Text> : null}
        <PrimaryButton testID="battle-create-go" label={messages.battle.home.create} onPress={onCreate} disabled={!valid || busy} />
      </Card>
    </Screen>
  );
}
