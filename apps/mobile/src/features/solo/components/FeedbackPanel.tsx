import type { FeedbackKind } from '@flag-rumble/game-core';
import { messages } from '@flag-rumble/kid-copy';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { announce, useReduceMotion } from '../../../platform/a11y';
import { colors, fonts, motion, sizes, space } from '../../../theme/tokens';
import { PrimaryButton } from '../ui';

interface FeedbackPanelProps {
  kind: FeedbackKind;
  line: string;
  points: number;
  cheer?: string | null;
  onNext: () => void;
}

/** Right = mint card with a ✓ mark; otherwise a cyan "learn it" card. Spoken by VoiceOver/TalkBack. */
export function FeedbackPanel({ kind, line, points, cheer = null, onNext }: FeedbackPanelProps) {
  const correct = kind === 'correct';
  const text = [line, correct && points > 0 ? `+${points}` : null, cheer].filter(Boolean).join(' ');
  const reduceMotion = useReduceMotion();
  const rise = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    announce(text);
  }, [text]);

  useEffect(() => {
    Animated.timing(rise, {
      toValue: 1,
      duration: reduceMotion ? 120 : motion.reveal,
      useNativeDriver: true,
    }).start();
  }, [rise, reduceMotion]);

  const translateY = rise.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 0 : 12, 0],
  });

  return (
    <Animated.View
      testID="feedback"
      style={[
        styles.panel,
        correct ? styles.right : styles.learn,
        { opacity: rise, transform: [{ translateY }] },
      ]}
    >
      <View style={styles.row}>
        <View
          style={[styles.mark, correct ? styles.markRight : styles.markLearn]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {correct ? <Text style={styles.tick}>✓</Text> : <View style={styles.bulb} />}
        </View>
        <Text style={styles.line} accessibilityLiveRegion="polite">
          {line}
          {correct && points > 0 ? <Text style={styles.points}> +{points}</Text> : null}
        </Text>
      </View>
      {cheer ? <Text style={styles.cheer}>{cheer}</Text> : null}
      <PrimaryButton testID="next" label={`${messages.ui.next} →`} onPress={onNext} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: sizes.radiusCard,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    gap: space.xs,
    borderBottomWidth: 6,
  },
  right: { backgroundColor: colors.mintTint, borderBottomColor: colors.mint },
  learn: { backgroundColor: colors.cyanTint, borderBottomColor: colors.cyan },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  mark: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  markRight: { backgroundColor: colors.mint },
  markLearn: { backgroundColor: colors.cyan },
  tick: { fontFamily: fonts.extrabold, fontSize: 24, color: colors.ink },
  bulb: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.surface },
  line: {
    flex: 1,
    fontFamily: fonts.extrabold,
    fontSize: sizes.textLg - 2,
    lineHeight: 28,
    color: colors.ink,
  },
  points: { color: colors.mintInk },
  cheer: { fontFamily: fonts.extrabold, fontSize: sizes.textLg - 2, color: colors.coralInk },
});
