import { DEFAULT_SETTINGS, validateNickname, type Profile, type RoundSettings } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSolo } from '../src/features/solo/RoundProvider';
import { PrimaryButton, Screen, ui } from '../src/features/solo/ui';
import { colors, sizes } from '../src/theme/tokens';

export default function StartScreen() {
  const { profile, profileLoaded } = useSolo();
  if (!profileLoaded) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }
  return <StartForm initial={profile} />;
}

function StartForm({ initial }: { initial: Profile | null }) {
  const router = useRouter();
  const { play } = useSolo();
  const [nickname, setNickname] = useState(initial?.nickname ?? '');
  const [touched, setTouched] = useState(false);
  const [settings] = useState<RoundSettings>(initial?.settings ?? DEFAULT_SETTINGS);

  const result = validateNickname(nickname);
  const error = !result.ok && (touched || nickname.length > 0) ? messages.nickname[result.reason] : null;

  const onPlay = () => {
    setTouched(true);
    if (!result.ok) return;
    play(result.value, settings);
    router.push('/play');
  };

  return (
    <Screen testID="start-screen">
      <Text style={ui.title} accessibilityRole="header">
        🚩 {messages.ui.appName}
      </Text>
      <View style={{ gap: 8 }}>
        <Text style={ui.label} nativeID="nameLabel">
          {messages.ui.nameLabel}
        </Text>
        <TextInput
          testID="nickname"
          accessibilityLabel={messages.ui.nameLabel}
          accessibilityLabelledBy="nameLabel"
          value={nickname}
          onChangeText={setNickname}
          onBlur={() => setTouched(true)}
          placeholder={messages.ui.namePlaceholder}
          autoCorrect={false}
          autoCapitalize="words"
          maxLength={24}
          returnKeyType="go"
          onSubmitEditing={onPlay}
          style={styles.input}
        />
        {error ? (
          <Text style={ui.error} accessibilityLiveRegion="polite" testID="nickname-error">
            {error}
          </Text>
        ) : null}
      </View>
      <PrimaryButton testID="play" label={messages.ui.play} onPress={onPlay} disabled={!result.ok} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: sizes.answerMinHeight,
    borderRadius: sizes.radius,
    borderWidth: 3,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    fontSize: sizes.fontLarge - 4,
    color: colors.text,
  },
});
