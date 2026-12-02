import { messages } from '@flag-rumble/kid-copy';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, sizes } from '../../../theme/tokens';

export type AnswerState = 'idle' | 'correct' | 'answer' | 'picked' | 'other';

interface AnswerButtonProps {
  label: string;
  code: string;
  state: AnswerState;
  disabled: boolean;
  onPick: (code: string) => void;
}

/** Large answer button; result shown with icon + words, wrong pick only a neutral outline. */
export function AnswerButton({ label, code, state, disabled, onPick }: AnswerButtonProps) {
  const badge =
    state === 'correct' ? `✓ ${messages.ui.correctBadge}` : state === 'answer' ? `✓ ${messages.ui.answerBadge}` : null;
  return (
    <Pressable
      testID={`answer-${code}`}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge.slice(2)}` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => onPick(code)}
      style={({ pressed }) => [
        styles.button,
        (state === 'correct' || state === 'answer') && styles.highlight,
        state === 'picked' && styles.picked,
        state === 'other' && styles.other,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.label} maxFontSizeMultiplier={2}>
        {label}
      </Text>
      {badge ? <Text style={styles.badge}>{badge}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: sizes.answerMinHeight,
    borderRadius: sizes.radius,
    borderWidth: 3,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  highlight: { borderColor: colors.correct, borderWidth: 5, backgroundColor: colors.correctBg },
  picked: { borderStyle: 'dashed', borderColor: colors.muted },
  other: { opacity: 0.55 },
  pressed: { transform: [{ scale: 0.97 }] },
  label: { fontSize: sizes.fontBody, fontWeight: '700', color: colors.text, textAlign: 'center' },
  badge: { fontSize: 16, fontWeight: '800', color: colors.correct, marginTop: 4 },
});
