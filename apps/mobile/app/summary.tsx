import { getCountry } from '@flag-rumble/flag-data';
import { summary } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Flag } from '../src/components/Flag';
import { Celebration } from '../src/features/solo/components/Celebration';
import { useSolo } from '../src/features/solo/RoundProvider';
import { PrimaryButton, Screen, SecondaryButton, ui } from '../src/features/solo/ui';
import { sizes } from '../src/theme/tokens';

export default function SummaryScreen() {
  const router = useRouter();
  const { round, newRound } = useSolo();
  const result = round ? summary(round) : null;

  // No finished round: a new one just started (Play again) → /play; nothing to show → start.
  useEffect(() => {
    if (!round || round.phase === 'abandoned') router.replace('/');
    else if (round.phase !== 'finished') router.replace('/play');
  }, [round, router]);

  if (!round || !result) return <Screen>{null}</Screen>;

  const message = result.perfect
    ? messages.summary.perfect
    : result.correctCount === 0
      ? messages.summary.zero
      : messages.summary.some;

  return (
    <Screen testID="summary-screen">
      <Text style={ui.title} accessibilityRole="header">
        {format(messages.summary.title, { name: result.nickname })}
      </Text>
      <View style={styles.stats}>
        <Text style={ui.label} testID="final-score">
          {format(messages.summary.score, { score: result.score })}
        </Text>
        <Text style={ui.label} testID="correct-count">
          {format(messages.summary.correct, { correct: result.correctCount, total: result.total })}
        </Text>
        <Text style={[ui.body, { textAlign: 'center' }]} testID="summary-message">
          {result.perfect ? '🏆 ' : '🌟 '}
          {message}
        </Text>
      </View>

      {result.missed.length > 0 ? (
        <View style={{ gap: 8 }} testID="missed-list">
          <Text style={[ui.label, { textAlign: 'center' }]} accessibilityRole="header">
            {messages.summary.learnTitle}
          </Text>
          <View style={styles.grid}>
            {result.missed.map((code) => {
              const name = getCountry(code).name;
              return (
                <View key={code} style={styles.item} testID={`missed-${code}`}>
                  <Flag code={code} width={130} label={`Flag of ${name}`} />
                  <Text style={[ui.body, { fontWeight: '700', textAlign: 'center' }]}>{name}</Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      <PrimaryButton
        testID="play-again"
        label={messages.ui.playAgain}
        onPress={() => {
          newRound(round.nickname, round.settings);
          router.replace('/play');
        }}
      />
      <SecondaryButton label={messages.ui.changeSettings} onPress={() => router.replace('/')} />
      {result.perfect ? <Celebration text="🏆" /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { alignItems: 'center', gap: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: sizes.gap, justifyContent: 'center' },
  item: { alignItems: 'center', gap: 6, width: 140 },
});
