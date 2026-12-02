import { messages } from '@flag-rumble/kid-copy';
import type { ErrorBoundaryProps } from 'expo-router';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton, SecondaryButton, ui } from '../features/solo/ui';
import { colors, sizes, space } from '../theme/tokens';

const copy = messages.error;

/**
 * Expo Router's `ErrorBoundary` for the root layout (issue #6): a friendly screen instead of a
 * blank or red one. The root layout's providers may be gone when this renders, so it brings its
 * own safe-area provider. Errors are only logged locally — no remote reporting (constitution III).
 */
export function ErrorFallback({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const goHome = () => {
    try {
      router.replace('/');
    } catch {
      // Navigation may be unavailable if the crash was in the navigator; retry still re-renders.
    }
    void retry();
  };

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.card} accessibilityRole="alert" testID="error-fallback">
          <Text style={[ui.title, styles.center]} accessibilityRole="header">
            {copy.title}
          </Text>
          <Text style={[ui.lede, styles.center]}>{copy.body}</Text>
          <PrimaryButton label={copy.retry} onPress={() => void retry()} />
          <SecondaryButton label={copy.home} onPress={goHome} style={styles.home} />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper, justifyContent: 'center', padding: space.sm },
  card: {
    gap: space.md,
    padding: space.lg,
    borderRadius: sizes.radiusCard,
    backgroundColor: colors.surface,
    alignItems: 'stretch',
  },
  center: { textAlign: 'center' },
  home: { alignSelf: 'center' },
});
