import { getCountry } from '@flag-rumble/flag-data';
import { summary } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Flag } from '../src/components/Flag';
import { Celebration } from '../src/features/solo/components/Celebration';
import { Mascot } from '../src/features/solo/components/Mascot';
import { ProgressDots } from '../src/features/solo/components/ProgressDots';
import { useSolo } from '../src/features/solo/RoundProvider';
import { PrimaryButton, SecondaryButton, ui } from '../src/features/solo/ui';
import { Screen } from '../src/features/solo/Screen';
import { useReduceMotion } from '../src/platform/a11y';
import { colors, fonts, motion, sizes, space } from '../src/theme/tokens';

/** Counts up from 0 to the child's real score (honest number only); instant with Reduce Motion. */
function useCountUp(target: number): number {
  const reduceMotion = useReduceMotion();
  const value = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (reduceMotion) {
      setShown(target);
      return;
    }
    const id = value.addListener(({ value: v }) => setShown(Math.round(v)));
    value.setValue(0);
    Animated.timing(value, { toValue: target, duration: motion.count, easing: Easing.out(Easing.exp), useNativeDriver: false }).start();
    return () => value.removeListener(id);
  }, [target, reduceMotion, value]);

  return reduceMotion ? target : shown;
}

/** Stat-Led: the real score is the giant figure, always paired with words. */
export default function SummaryScreen() {
  const router = useRouter();
  const { round, newRound } = useSolo();
  const result = round ? summary(round) : null;
  const shown = useCountUp(result?.score ?? 0);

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
      <Text style={[ui.title, { marginTop: space.sm }]} accessibilityRole="header">
        {format(messages.summary.title, { name: result.nickname })}
      </Text>

      <View style={styles.scoreCard}>
        <View style={styles.mascot}>
          <Mascot size="lg" mood={result.perfect ? 'cheer' : 'wave'} />
        </View>
        <View
          style={styles.figureRow}
          accessible
          accessibilityLabel={format(messages.summary.score, { score: result.score })}
          testID="final-score"
        >
          <View style={styles.figureBar}>
            <Text style={styles.figure}>{shown}</Text>
          </View>
          <Text style={styles.unit}>{messages.summary.pointsWord}</Text>
        </View>
        <Text style={styles.correct} testID="correct-count">
          {format(messages.summary.correct, { correct: result.correctCount, total: result.total })}
        </Text>
        <ProgressDots questions={round.questions} current={null} />
        <Text style={ui.lede} testID="summary-message">
          {message}
        </Text>
      </View>

      {result.missed.length > 0 ? (
        <View style={{ gap: space.sm }} testID="missed-list">
          <Text style={ui.title} accessibilityRole="header">
            {messages.summary.learnTitle}
          </Text>
          <View style={styles.grid}>
            {result.missed.map((code, i) => {
              const name = getCountry(code).name;
              return (
                <View
                  key={code}
                  style={[styles.learnCard, { transform: [{ rotate: i % 2 ? '1.5deg' : '-1.5deg' }] }]}
                  testID={`missed-${code}`}
                >
                  <Flag code={code} width={120} label={`Flag of ${name}`} />
                  <Text style={styles.learnName}>{name}</Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      <View style={{ gap: space.sm }}>
        <PrimaryButton
          testID="play-again"
          label={messages.ui.playAgain}
          onPress={() => {
            newRound(round.nickname, round.settings);
            router.replace('/play');
          }}
        />
        <SecondaryButton label={messages.ui.changeSettings} onPress={() => router.replace('/')} />
      </View>
      {result.perfect ? <Celebration text={messages.summary.perfectShort} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scoreCard: {
    gap: space.xs,
    padding: space.md,
    paddingTop: space.lg,
    borderRadius: sizes.radiusCard,
    backgroundColor: colors.surface,
    borderBottomWidth: 6,
    borderBottomColor: colors.rule,
  },
  mascot: { position: 'absolute', right: space.sm, top: space.sm },
  figureRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s2xs, flexWrap: 'wrap' },
  figureBar: { borderBottomWidth: 10, borderBottomColor: colors.pear, paddingBottom: 0 },
  figure: {
    fontFamily: fonts.extrabold,
    fontSize: sizes.textFigure,
    lineHeight: sizes.textFigure,
    letterSpacing: -2,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  unit: { fontFamily: fonts.extrabold, fontSize: sizes.textLg, color: colors.ink2, marginBottom: space.s2xs },
  correct: { fontFamily: fonts.extrabold, fontSize: sizes.textXl, lineHeight: sizes.textXl * 1.15, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  learnCard: {
    alignItems: 'center',
    gap: space.s2xs,
    padding: space.xs,
    borderRadius: 20,
    backgroundColor: colors.cyanTint,
    borderBottomWidth: 5,
    borderBottomColor: colors.cyan,
    width: 150,
  },
  learnName: { fontFamily: fonts.extrabold, fontSize: sizes.textSm, color: colors.ink, textAlign: 'center' },
});
