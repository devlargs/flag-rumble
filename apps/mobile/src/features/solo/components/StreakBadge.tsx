import { format, messages } from '@flag-rumble/kid-copy';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, space } from '../../../theme/tokens';

/** Shown from 2 in a row; disappears quietly when a streak ends (FR-014). */
export function StreakBadge({ streak }: { streak: number }) {
  if (streak < 2) return null;
  const hot = streak >= 3;
  return (
    <View style={[styles.badge, hot && styles.hot]} testID="streak-badge">
      <View style={styles.flame} />
      <Text style={[styles.text, hot && { color: colors.coralInk }]}>{format(messages.ui.streakBadge, { n: streak })}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3xs,
    paddingHorizontal: space.xs,
    paddingVertical: space.s3xs,
    borderRadius: 999,
    backgroundColor: colors.paper2,
  },
  hot: { backgroundColor: colors.coralTint },
  flame: { width: 12, height: 16, borderRadius: 8, backgroundColor: colors.coral },
  text: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.ink },
});
