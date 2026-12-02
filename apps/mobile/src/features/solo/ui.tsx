import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, sizes, space } from '../../theme/tokens';

interface ChunkyProps {
  face: string;
  edge: string;
  radius: number;
  onPress: () => void;
  children: ReactNode;
  disabled?: boolean;
  accessibilityLabel?: string | undefined;
  accessibilityRole?: 'button' | 'radio';
  accessibilityState?: { disabled?: boolean; selected?: boolean; checked?: boolean };
  testID?: string | undefined;
  style?: StyleProp<ViewStyle>;
  faceStyle?: StyleProp<ViewStyle>;
}

/**
 * The "press is the feedback" physics (design.md § Shape and physics): a solid colour edge under
 * the face; pressing moves the face DOWN onto its edge. Outer height never changes.
 */
export function Chunky({
  face,
  edge,
  radius,
  onPress,
  children,
  disabled = false,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
  testID,
  style,
  faceStyle,
}: ChunkyProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, ...accessibilityState }}
      disabled={disabled}
      onPress={onPress}
      style={[{ borderRadius: radius, backgroundColor: edge }, style]}
    >
      {({ pressed }) => (
        <View
          style={[
            {
              // Fill the button when a row/grid stretches it, so the edge stays a constant
              // `sizes.edge` instead of absorbing the extra height as a thick band.
              flexGrow: 1,
              backgroundColor: face,
              borderRadius: radius,
              marginTop: pressed ? sizes.edge - 1 : 0,
              marginBottom: pressed ? 1 : sizes.edge,
            },
            faceStyle,
          ]}
        >
          {children}
        </View>
      )}
    </Pressable>
  );
}

/** Primary action: the pear push button. One per screen moment. */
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
    <Chunky
      testID={testID}
      accessibilityLabel={label}
      face={disabled ? colors.paper3 : colors.pear}
      edge={disabled ? colors.rule : colors.pearDeep}
      radius={sizes.radiusPill}
      onPress={onPress}
      disabled={disabled}
      faceStyle={styles.pushFace}
    >
      <Text style={[styles.pushText, disabled && { color: colors.ink2 }]} numberOfLines={1}>
        {label}
      </Text>
    </Chunky>
  );
}

/** Secondary action: surface face on a rule edge. */
export function SecondaryButton({ label, onPress, style }: { label: string; onPress: () => void; style?: ViewStyle }) {
  return (
    <Chunky
      accessibilityLabel={label}
      face={colors.surface}
      edge={colors.rule}
      radius={sizes.radiusPill}
      onPress={onPress}
      style={[{ alignSelf: 'flex-start' }, style]}
      faceStyle={styles.softFace}
    >
      <Text style={styles.softText} numberOfLines={1}>
        {label}
      </Text>
    </Chunky>
  );
}

export const ui = StyleSheet.create({
  display: { fontFamily: fonts.extrabold, fontSize: sizes.textDisplay, lineHeight: sizes.textDisplay * 1.05, letterSpacing: -1, color: colors.ink },
  title: { fontFamily: fonts.extrabold, fontSize: sizes.textXl, lineHeight: sizes.textXl * 1.1, letterSpacing: -0.6, color: colors.ink },
  label: { fontFamily: fonts.extrabold, fontSize: sizes.textMd, color: colors.ink },
  body: { fontFamily: fonts.medium, fontSize: sizes.textMd, color: colors.ink, lineHeight: 28 },
  muted: { fontFamily: fonts.medium, fontSize: sizes.textXs, color: colors.ink2 },
  lede: { fontFamily: fonts.medium, fontSize: sizes.textMd, color: colors.ink2, lineHeight: 28 },
  error: { fontFamily: fonts.bold, fontSize: sizes.textSm, color: colors.coralInk },
});

const styles = StyleSheet.create({
  pushFace: { minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  pushText: { fontFamily: fonts.extrabold, fontSize: sizes.textLg, color: colors.ink },
  softFace: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md },
  softText: { fontFamily: fonts.bold, fontSize: sizes.textMd, color: colors.ink },
});
