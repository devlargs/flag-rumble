import { DEFAULT_SETTINGS, validateNickname, type Profile, type RoundSettings } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import { FlagStack } from '../src/features/solo/components/FlagStack';
import { DifficultyToggle, RegionPicker, RelaxedSwitch } from '../src/features/solo/components/SettingsPickers';
import { useSolo } from '../src/features/solo/RoundProvider';
import { HomeConfirmBanner } from '../src/features/account/HomeConfirmBanner';
import { PrimaryButton, SecondaryButton, ui } from '../src/features/solo/ui';
import { Screen } from '../src/features/solo/Screen';
import { colors, fonts, sizes, space } from '../src/theme/tokens';

export default function StartScreen() {
  const { profile, profileLoaded } = useSolo();
  if (!profileLoaded) {
    return (
      <Screen>
        <ActivityIndicator color={colors.ink} />
      </Screen>
    );
  }
  return <StartForm initial={profile} />;
}

/** Split layout on phones: flag stack + mascot on top, words, then the setup card. */
function StartForm({ initial }: { initial: Profile | null }) {
  const router = useRouter();
  const { play } = useSolo();
  const [nickname, setNickname] = useState(initial?.nickname ?? '');
  const [touched, setTouched] = useState(false);
  const [settings, setSettings] = useState<RoundSettings>(initial?.settings ?? DEFAULT_SETTINGS);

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
      <FlagStack />
      <View style={{ gap: space.s2xs }}>
        <Text style={ui.display} accessibilityRole="header">
          {messages.ui.headline}
        </Text>
        <Text style={ui.lede}>{messages.ui.tagline}</Text>
      </View>

      <HomeConfirmBanner />

      <View style={styles.card}>
        <View style={{ gap: space.s2xs }}>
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
            placeholderTextColor={colors.ink2}
            autoCorrect={false}
            autoCapitalize="words"
            maxLength={24}
            returnKeyType="go"
            onSubmitEditing={onPlay}
            style={[styles.input, error ? styles.inputError : null]}
          />
          {error ? (
            <Text style={ui.error} accessibilityLiveRegion="polite" testID="nickname-error">
              {error}
            </Text>
          ) : null}
        </View>
        <RegionPicker value={settings.region} onChange={(region) => setSettings((s) => ({ ...s, region }))} />
        <DifficultyToggle value={settings.difficulty} onChange={(difficulty) => setSettings((s) => ({ ...s, difficulty }))} />
        <RelaxedSwitch value={settings.relaxed} onChange={(relaxed) => setSettings((s) => ({ ...s, relaxed }))} />
        <PrimaryButton testID="play" label={messages.ui.play} onPress={onPlay} disabled={!result.ok} />
      </View>

      <View style={styles.battle}>
        <PrimaryButton testID="battle-home-create" label={`⚔️ ${messages.battle.home.create}`} onPress={() => router.push('/battle')} />
        <View style={styles.battleRow}>
          <SecondaryButton label={messages.battle.home.join} onPress={() => router.push('/join')} />
          <SecondaryButton label={messages.battle.home.account} onPress={() => router.push('/account')} />
        </View>
      </View>

      <View style={styles.foot}>
        <Text style={ui.muted}>{messages.ui.footer}</Text>
        <Text style={ui.muted}>{messages.ui.flagCredit}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  battle: { gap: space.xs },
  battleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  card: {
    gap: space.md,
    padding: space.md,
    borderRadius: sizes.radiusCard,
    backgroundColor: colors.surface,
    borderBottomWidth: 6,
    borderBottomColor: colors.rule,
  },
  input: {
    minHeight: 60,
    borderRadius: sizes.radiusInput,
    borderWidth: 3,
    borderColor: colors.rule,
    backgroundColor: colors.paper,
    paddingHorizontal: space.sm,
    fontFamily: fonts.bold,
    fontSize: sizes.textLg - 2,
    color: colors.ink,
  },
  inputError: { borderColor: colors.coralInk, borderStyle: 'dashed' },
  foot: { gap: space.s3xs, paddingTop: space.sm, borderTopWidth: 2, borderTopColor: colors.rule },
});
