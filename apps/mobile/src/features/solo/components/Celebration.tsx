import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { useReduceMotion } from '../../../platform/a11y';
import { colors, fonts, sizes, space } from '../../../theme/tokens';

const BURST = '50,0 60,40 100,50 60,60 50,100 40,60 0,50 40,40';

/** The coral moment for streak milestones and perfect rounds. Visual only; no flashing. */
export function Celebration({ text }: { text: string }) {
  const reduceMotion = useReduceMotion();
  const pop = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.timing(pop, { toValue: 1, duration: 320, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }),
      Animated.delay(1000),
      Animated.timing(pop, { toValue: 0, duration: 280, useNativeDriver: true }),
    ]).start();
  }, [pop, reduceMotion]);

  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

  return (
    <View pointerEvents="none" style={styles.overlay} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden testID="celebration">
      <Animated.View style={[styles.card, { opacity: pop, transform: [{ scale }, { rotate: '-2deg' }] }]}>
        <Text style={styles.text}>{text}</Text>
        {!reduceMotion
          ? [
              { top: -18, left: -12 },
              { top: -22, right: 18 },
              { bottom: -18, left: '40%' as const },
            ].map((pos, i) => (
              <View key={i} style={[styles.burst, pos]}>
                <Svg width={30} height={30} viewBox="0 0 100 100">
                  <Polygon points={BURST} fill={colors.coral} />
                </Svg>
              </View>
            ))
          : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  card: {
    backgroundColor: colors.coral,
    borderRadius: sizes.radiusCard,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderBottomWidth: 8,
    borderBottomColor: colors.coralInk,
  },
  text: { fontFamily: fonts.extrabold, fontSize: sizes.textXl, color: colors.ink, textAlign: 'center' },
  burst: { position: 'absolute' },
});
