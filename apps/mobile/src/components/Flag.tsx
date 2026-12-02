import type { CountryCode } from '@flag-rumble/flag-data';
import { View } from 'react-native';
import { flagAssets } from '../platform/flagAssets';
import { colors } from '../theme/tokens';

interface FlagProps {
  code: CountryCode;
  /** Accessible label. For quiz flags this must NOT reveal the answer. */
  label?: string;
  width?: number;
  /** Purely decorative (hidden from screen readers). */
  decorative?: boolean;
}

/** Bundled flag image (SVG compiled into the app — works offline). */
export function Flag({ code, label = '', width = 300, decorative = false }: FlagProps) {
  const Svg = flagAssets[code];
  const height = (width * 3) / 4;
  const radius = width > 200 ? 18 : 12;
  return (
    <View
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : label}
      testID={`flag-${code}`}
      style={{
        width,
        height,
        borderRadius: radius,
        borderWidth: 3,
        borderColor: colors.surface,
        overflow: 'hidden',
        backgroundColor: colors.surface,
      }}
    >
      {Svg ? <Svg width={width - 6} height={height - 6} preserveAspectRatio="xMidYMid slice" /> : null}
    </View>
  );
}
