import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { useReduceMotion } from '../../../platform/a11y';
import { colors } from '../../../theme/tokens';

export type MascotMood = 'wave' | 'cheer';

const STAR = '50,0 63,37 100,50 63,63 50,100 37,63 0,50 37,37';
const BURST = '50,0 60,40 100,50 60,60 50,100 40,60 0,50 40,40';

/**
 * The one character moment (design.md): a pear flag on a pole. Waves gently at rest; cheers with
 * coral star bursts after a right answer. Still under Reduce Motion. Hidden from screen readers.
 */
export function Mascot({ mood = 'wave', size = 'md' }: { mood?: MascotMood; size?: 'md' | 'lg' }) {
  const reduceMotion = useReduceMotion();
  const scale = size === 'lg' ? 1.35 : 1;
  const wave = useRef(new Animated.Value(0)).current;
  const burst = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    wave.stopAnimation();
    if (reduceMotion) {
      wave.setValue(0);
      return;
    }
    const anim =
      mood === 'cheer'
        ? Animated.sequence([
            Animated.timing(wave, { toValue: -1, duration: 220, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
            Animated.timing(wave, { toValue: 1, duration: 220, useNativeDriver: true }),
            Animated.timing(wave, { toValue: -1, duration: 220, useNativeDriver: true }),
            Animated.timing(wave, { toValue: 0, duration: 260, useNativeDriver: true }),
          ])
        : Animated.loop(
            Animated.sequence([
              Animated.timing(wave, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
              Animated.timing(wave, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
            ]),
          );
    anim.start();
    if (mood === 'cheer') {
      burst.setValue(0);
      Animated.timing(burst, { toValue: 1, duration: 520, easing: Easing.out(Easing.exp), useNativeDriver: true }).start();
    }
    return () => anim.stop();
  }, [mood, reduceMotion, wave, burst]);

  const rotate = wave.interpolate({ inputRange: [-1, 0, 1], outputRange: [mood === 'cheer' ? '-12deg' : '-4deg', '0deg', '4deg'] });
  const scaleX = wave.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.06, 1, 0.95] });
  const burstScale = burst.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1.25, 1.5] });
  const burstOpacity = burst.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] });

  return (
    <View
      style={{ width: 64 * scale, height: 76 * scale }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      testID="mascot"
    >
      <View style={[styles.pole, { borderRadius: 6 * scale }]} />
      <View style={[styles.knob, { width: 14 * scale, height: 14 * scale, borderRadius: 7 * scale, left: 1 * scale, top: -6 * scale }]} />
      <Animated.View
        style={[
          styles.cloth,
          { borderTopRightRadius: 14 * scale, borderBottomRightRadius: 14 * scale, transform: [{ rotate }, { scaleX }] },
        ]}
      >
        <Svg width="34%" height="50%" viewBox="0 0 100 100">
          <Polygon points={STAR} fill={colors.cyan} />
        </Svg>
      </Animated.View>
      {mood === 'cheer' && !reduceMotion
        ? [
            { top: -6 * scale, left: 48 * scale },
            { top: 20 * scale, left: 66 * scale },
            { top: -16 * scale, left: 18 * scale },
          ].map((pos, i) => (
            <Animated.View
              key={i}
              style={[styles.burst, pos, { opacity: burstOpacity, transform: [{ scale: burstScale }, { rotate: `${20 + i * 15}deg` }] }]}
            >
              <Svg width={24} height={24} viewBox="0 0 100 100">
                <Polygon points={BURST} fill={colors.coral} />
              </Svg>
            </Animated.View>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pole: { position: 'absolute', left: '8%', top: 0, bottom: 0, width: '12%', backgroundColor: colors.ink },
  knob: { position: 'absolute', backgroundColor: colors.pearDeep },
  cloth: {
    position: 'absolute',
    left: '18%',
    top: '6%',
    width: '78%',
    height: '52%',
    backgroundColor: colors.pear,
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    borderBottomWidth: 5,
    borderBottomColor: colors.pearDeep,
    alignItems: 'center',
    justifyContent: 'center',
    transformOrigin: 'left center',
  },
  burst: { position: 'absolute', width: 24, height: 24 },
});
