import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useReduceMotion } from '../../../platform/a11y';
import { colors } from '../../../theme/tokens';

/**
 * Big cheer for streak milestones. Visual only (words are in the spoken feedback).
 * With Reduce Motion on it appears without animation (constitution VI).
 */
export function Celebration({ text }: { text: string }) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0.4)).current;

  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
  }, [reduceMotion, scale]);

  return (
    <View pointerEvents="none" style={styles.overlay} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden testID="celebration">
      <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
        <Text style={styles.text}>{text}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.celebrate,
    borderWidth: 4,
    borderRadius: 28,
    paddingHorizontal: 32,
    paddingVertical: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  text: { fontSize: 32, fontWeight: '900', color: colors.celebrate, textAlign: 'center' },
});
