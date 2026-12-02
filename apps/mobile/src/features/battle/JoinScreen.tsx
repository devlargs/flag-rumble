import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, normalizeRoomCode, validateNickname } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts, sizes, space } from '../../theme/tokens';
import { useSolo } from '../solo/RoundProvider';
import { Screen } from '../solo/Screen';
import { PrimaryButton, ui } from '../solo/ui';
import { errorText } from './errors';
import { b, Card, NicknameInput } from './kit';
import { useBattle, useDefaultNickname } from './useBattle';

/** Keeps only allowed characters: look-alikes (I, L, O, 0, 1) are rejected as you type. */
export function cleanCode(raw: string): string {
  return raw
    .toUpperCase()
    .split('')
    .filter((c) => ROOM_CODE_ALPHABET.includes(c))
    .join('')
    .slice(0, ROOM_CODE_LENGTH);
}

export function JoinScreen({ initialCode = '' }: { initialCode?: string }) {
  const { runtime, state } = useBattle();
  const { profile, profileLoaded } = useSolo();
  const router = useRouter();
  const defaultName = useDefaultNickname(runtime, profile?.nickname ?? null, profileLoaded);
  const [code, setCode] = useState(cleanCode(initialCode));
  const [typed, setTyped] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nickname = typed ?? defaultName ?? '';
  const ready = normalizeRoomCode(code) !== null && validateNickname(nickname).ok;

  if (defaultName === null || !runtime) {
    return (
      <Screen>
        <ActivityIndicator color={colors.ink} />
      </Screen>
    );
  }
  const onJoin = async () => {
    setBusy(true);
    const ok = await runtime.store.joinRoom(code, nickname);
    setBusy(false);
    const roomId = runtime.store.getState().roomId;
    if (ok && roomId) router.replace(`/battle/${roomId}`);
  };
  return (
    <Screen testID="battle-join">
      <Text style={ui.title} accessibilityRole="header">
        {messages.battle.join.title}
      </Text>
      <Card>
        <Text style={ui.label}>{messages.battle.join.codeLabel}</Text>
        <TextInput
          testID="battle-code"
          accessibilityLabel={messages.battle.join.codeLabel}
          accessibilityHint={messages.battle.join.codeHint}
          value={code}
          onChangeText={(v) => setCode(cleanCode(v))}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={12}
          style={[b.input, styles.code]}
        />
        <View style={styles.boxes} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {Array.from({ length: ROOM_CODE_LENGTH }, (_, i) => (
            <View key={i} style={[styles.box, i < code.length && styles.boxFilled]}>
              <Text style={styles.boxText}>{code[i] ?? ''}</Text>
            </View>
          ))}
        </View>
        <Text style={b.hint}>{messages.battle.join.codeHint}</Text>
        <NicknameInput value={nickname} onChange={setTyped} touched={false} />
        {state.error ? (
          <Text style={ui.error} accessibilityLiveRegion="polite">
            ⚠️ {errorText(state.error)}
          </Text>
        ) : null}
        <PrimaryButton testID="battle-join-go" label={messages.battle.join.join} onPress={onJoin} disabled={!ready || busy} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  code: { letterSpacing: 8, fontFamily: fonts.extrabold },
  boxes: { flexDirection: 'row', gap: space.s2xs },
  box: {
    flex: 1,
    minHeight: 56,
    borderRadius: sizes.radiusInput,
    borderWidth: 3,
    borderColor: colors.rule,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: { borderColor: colors.cyan },
  boxText: { fontFamily: fonts.extrabold, fontSize: sizes.textLg, color: colors.ink },
});
