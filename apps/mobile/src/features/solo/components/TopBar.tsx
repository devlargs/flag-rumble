import { messages } from '@flag-rumble/kid-copy';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, sizes, space } from '../../../theme/tokens';
import { useSolo } from '../RoundProvider';
import { SoundSwitch } from './SettingsPickers';

/** N9 edge-aligned: wordmark left, Sound right, nothing between (design.md § Top bar). */
export function TopBar() {
  const { profile, setMuted } = useSolo();
  return (
    <View style={styles.bar}>
      <View style={styles.wordmark} accessibilityRole="header">
        <View style={styles.mark} />
        <Text style={styles.wordmarkText}>{messages.ui.appName}</Text>
      </View>
      <SoundSwitch muted={profile?.muted ?? false} onChange={setMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.sm,
    paddingVertical: space.s2xs,
  },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: space.s2xs },
  mark: {
    width: 22,
    height: 18,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: colors.pear,
    borderLeftWidth: 4,
    borderLeftColor: colors.ink,
  },
  wordmarkText: { fontFamily: fonts.extrabold, fontSize: sizes.textMd, letterSpacing: -0.5, color: colors.ink },
});
