import { format, messages } from '@flag-rumble/kid-copy';
import { StyleSheet, Text } from 'react-native';
import { colors } from '../../../theme/tokens';

export function StreakBadge({ streak }: { streak: number }) {
  if (streak < 2) return null;
  return (
    <Text style={styles.badge} testID="streak-badge">
      🔥 {format(messages.ui.streakBadge, { n: streak })}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.celebrate,
    backgroundColor: '#ede9fe',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    overflow: 'hidden',
  },
});
