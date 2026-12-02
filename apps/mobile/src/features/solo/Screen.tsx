import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '../../theme/tokens';
import { TopBar } from './components/TopBar';

/** Every screen: safe area, the N9 top bar, then scrolling content (design.md § Top bar). */
export function Screen({
  children,
  testID,
  topBar = true,
  contentStyle,
}: {
  children: ReactNode;
  testID?: string;
  topBar?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView style={styles.safe} testID={testID}>
      {topBar ? <TopBar /> : null}
      <ScrollView
        contentContainerStyle={[styles.content, contentStyle]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: space.sm, paddingBottom: space.xl, gap: space.md, flexGrow: 1 },
});
