import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, sizes } from '../../theme/tokens';

export function Screen({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <SafeAreaView style={styles.safe} testID={testID}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.primary, disabled && styles.disabled]}
    >
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, style }: { label: string; onPress: () => void; style?: ViewStyle }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.secondary, style]}>
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

export const ui = StyleSheet.create({
  title: { fontSize: sizes.fontTitle, fontWeight: '900', color: colors.text, textAlign: 'center' },
  label: { fontSize: sizes.fontLarge - 4, fontWeight: '700', color: colors.text },
  body: { fontSize: sizes.fontBody, color: colors.text },
  muted: { fontSize: 16, color: colors.muted },
  error: { fontSize: sizes.fontBody, fontWeight: '700', color: colors.reveal },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: sizes.gap, gap: sizes.gap, flexGrow: 1 },
  primary: {
    minHeight: sizes.answerMinHeight,
    borderRadius: sizes.radius,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  disabled: { opacity: 0.45 },
  primaryText: { color: colors.primaryText, fontSize: sizes.fontLarge - 2, fontWeight: '800' },
  secondary: {
    minHeight: sizes.tapMin,
    borderRadius: sizes.radius,
    borderWidth: 3,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    alignSelf: 'center',
  },
  secondaryText: { fontSize: sizes.fontBody, fontWeight: '700', color: colors.text },
});
