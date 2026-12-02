import { messages } from '@flag-rumble/kid-copy';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, sizes, space } from '../../../theme/tokens';
import { Chunky } from '../ui';

export type AnswerState = 'idle' | 'correct' | 'answer' | 'picked' | 'other';

interface AnswerButtonProps {
  label: string;
  code: string;
  state: AnswerState;
  disabled: boolean;
  onPick: (code: string) => void;
}

/**
 * Chunky answer button. The right answer turns mint with "✓ Answer"/"✓ Correct" (words, not colour
 * alone); a wrong pick only gets a dashed neutral outline and stays pressed down. Never red.
 */
export function AnswerButton({ label, code, state, disabled, onPick }: AnswerButtonProps) {
  const highlight = state === 'correct' || state === 'answer';
  const badge = state === 'correct' ? `✓ ${messages.ui.correctBadge}` : state === 'answer' ? `✓ ${messages.ui.answerBadge}` : null;
  return (
    <Chunky
      testID={`answer-${code}`}
      accessibilityLabel={badge ? `${label}, ${badge.slice(2)}` : label}
      disabled={disabled}
      onPress={() => onPick(code)}
      face={highlight ? colors.mintTint : colors.surface}
      edge={highlight ? colors.mintInk : state === 'picked' ? colors.paper : colors.rule}
      radius={sizes.radiusAnswer}
      style={[styles.outer, state === 'other' && styles.other, state === 'picked' && styles.pickedOuter]}
      faceStyle={[styles.face, highlight && styles.highlight, state === 'picked' && styles.picked]}
    >
      <View style={styles.inner}>
        <Text style={styles.label} maxFontSizeMultiplier={2}>
          {label}
        </Text>
        {badge ? <Text style={styles.badge}>{badge}</Text> : null}
      </View>
    </Chunky>
  );
}

const styles = StyleSheet.create({
  outer: { flexBasis: '46%', flexGrow: 1 },
  other: { opacity: 0.5 },
  pickedOuter: { paddingTop: 3 },
  face: {
    minHeight: sizes.answerMinHeight - sizes.edge,
    borderWidth: 3,
    borderColor: 'transparent',
    justifyContent: 'center',
    paddingVertical: space.xs,
    paddingHorizontal: space.s2xs,
  },
  highlight: { borderColor: colors.mintInk },
  picked: { borderStyle: 'dashed', borderColor: colors.ink2, marginBottom: 2, marginTop: 0 },
  inner: { alignItems: 'center', gap: 4 },
  label: { fontFamily: fonts.extrabold, fontSize: sizes.textMd - 1, color: colors.ink, textAlign: 'center' },
  badge: { fontFamily: fonts.extrabold, fontSize: sizes.textXs, color: colors.mintInk },
});
