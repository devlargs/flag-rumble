import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorFallback } from '../src/components/ErrorFallback';
import { recoverFromLink } from '../src/features/account/recovery';
import { RoundProvider } from '../src/features/solo/RoundProvider';
import { colors } from '../src/theme/tokens';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

// Expo Router shows this instead of a blank/red screen when any route throws while rendering (#6).
export { ErrorFallback as ErrorBoundary };

export default function RootLayout() {
  // Fonts are bundled in the app (design.md § Typography) — no network needed.
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync().catch(() => undefined);
  }, [loaded, error]);

  // Password reset links that arrive while the app is already open (R20).
  useEffect(() => {
    const sub = Linking.addEventListener('url', ({ url }) => void recoverFromLink(url));
    return () => sub.remove();
  }, []);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <RoundProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }} />
      </RoundProvider>
    </SafeAreaProvider>
  );
}
