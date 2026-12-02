import { StyleSheet, View } from 'react-native';
import { Flag } from '../../../components/Flag';
import { colors } from '../../../theme/tokens';
import { Mascot } from './Mascot';

const STACK = [
  { code: 'BR', left: '2%', top: 24, rotate: '-9deg', z: 0 },
  { code: 'JP', left: '30%', top: 0, rotate: '4deg', z: 1 },
  { code: 'KE', left: '52%', top: 52, rotate: '-3deg', z: 0 },
] as const;

/** Start-screen art: three real bundled flags, tilted like dropped cards, plus the mascot. */
export function FlagStack() {
  return (
    <View style={styles.wrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {STACK.map((c) => (
        <View key={c.code} style={[styles.card, { left: c.left, top: c.top, zIndex: c.z, transform: [{ rotate: c.rotate }] }]}>
          <Flag code={c.code} width={140} decorative />
        </View>
      ))}
      <View style={styles.mascot}>
        <Mascot size="lg" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 200, width: '100%', maxWidth: 420, alignSelf: 'center' },
  card: {
    position: 'absolute',
    padding: 8,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderBottomWidth: 6,
    borderBottomColor: colors.rule,
  },
  mascot: { position: 'absolute', right: '2%', bottom: 0, zIndex: 2 },
});
