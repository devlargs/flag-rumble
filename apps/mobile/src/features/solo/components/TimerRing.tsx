import { QUESTION_TIME_MS } from '@flag-rumble/game-core';
import { format, messages } from '@flag-rumble/kid-copy';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, fonts } from '../../../theme/tokens';

/** Countdown as a shrinking ring AND a number — never colour alone (FR-009). */
export function TimerRing({ remainingMs }: { remainingMs: number }) {
  const seconds = Math.ceil(remainingMs / 1000);
  const fraction = Math.max(0, Math.min(1, remainingMs / QUESTION_TIME_MS));
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <View
      testID="timer"
      accessible
      accessibilityRole="timer"
      accessibilityLabel={format(messages.ui.secondsLeft, { seconds })}
      style={styles.wrap}
    >
      <Svg width={64} height={64} viewBox="0 0 64 64">
        <Circle cx={32} cy={32} r={r} stroke={colors.paper3} strokeWidth={8} fill="none" />
        <Circle
          cx={32}
          cy={32}
          r={r}
          stroke={colors.cyan}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - fraction)}
          transform="rotate(-90 32 32)"
        />
      </Svg>
      <Text style={styles.number}>{seconds}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  number: { position: 'absolute', fontFamily: fonts.extrabold, fontSize: 22, color: colors.ink },
});
