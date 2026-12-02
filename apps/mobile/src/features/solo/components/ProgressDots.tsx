import type { Question } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';

/** Ten stops for the round: ✓ mint = right, cyan ring = to learn, pear = now. Spoken summary too. */
export function ProgressDots({ questions, current }: { questions: readonly Question[]; current: number | null }) {
  const right = questions.filter((q) => q.result?.correct).length;
  const learn = questions.filter((q) => q.result && !q.result.correct).length;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${messages.ui.progressLabel}: ${right} ${messages.ui.progressRight}, ${learn} ${messages.ui.progressLearn}${
        current !== null ? `, ${format(messages.ui.progressNow, { n: current + 1 })}` : ''
      }`}
    >
      {questions.map((q, i) => {
        const state = q.result ? (q.result.correct ? 'right' : 'learn') : i === current ? 'now' : 'later';
        return (
          <View key={q.index} style={[styles.dot, styles[state]]} testID={`dot-${state}`}>
            {state === 'right' ? <Text style={styles.tick}>✓</Text> : null}
            {state === 'learn' ? <View style={styles.learnDot} /> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: colors.rule,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  right: { borderColor: colors.mintInk, backgroundColor: colors.mint },
  learn: { borderColor: colors.cyan, backgroundColor: colors.cyanTint },
  now: { borderColor: colors.ink, backgroundColor: colors.pear, transform: [{ scale: 1.15 }] },
  later: {},
  tick: { fontFamily: fonts.extrabold, fontSize: 12, lineHeight: 14, color: colors.ink },
  learnDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.cyanInk },
});
