import type { FeedbackKind } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { announce } from '../../../platform/a11y';
import { colors, sizes } from '../../../theme/tokens';

interface FeedbackPanelProps {
  kind: FeedbackKind;
  line: string;
  points: number;
  cheer?: string | null;
  onNext: () => void;
}

/** Friendly result + correct country, spoken by VoiceOver/TalkBack (FR-015–FR-017). */
export function FeedbackPanel({ kind, line, points, cheer = null, onNext }: FeedbackPanelProps) {
  const correct = kind === 'correct';
  const text = [line, correct && points > 0 ? `+${points}` : null, cheer].filter(Boolean).join(' ');

  useEffect(() => {
    announce(text);
  }, [text]);

  return (
    <View testID="feedback" style={[styles.panel, correct ? styles.correct : styles.reveal]}>
      <Text style={styles.line} accessibilityLiveRegion="polite">
        {correct ? '⭐ ' : '💡 '}
        {line}
        {correct && points > 0 ? <Text style={styles.points}> +{points}</Text> : null}
      </Text>
      {cheer ? <Text style={styles.cheer}>{cheer}</Text> : null}
      <Pressable accessibilityRole="button" onPress={onNext} style={styles.next} testID="next">
        <Text style={styles.nextText}>{messages.ui.next} →</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: sizes.radius,
    borderWidth: 3,
    padding: sizes.gap,
    backgroundColor: colors.surface,
    gap: 12,
    alignSelf: 'stretch',
  },
  correct: { borderColor: colors.correct },
  reveal: { borderColor: colors.reveal },
  line: { fontSize: sizes.fontLarge - 4, fontWeight: '800', color: colors.text, textAlign: 'center' },
  points: { color: colors.correct },
  cheer: { color: colors.celebrate, fontSize: sizes.fontLarge - 4, fontWeight: '900', textAlign: 'center' },
  next: {
    minHeight: sizes.answerMinHeight,
    borderRadius: sizes.radius,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextText: { color: colors.primaryText, fontSize: sizes.fontLarge - 4, fontWeight: '800' },
});
