import type { CountryCode } from '@flag-rumble/flag-data';
import { View } from 'react-native';
import { flagAssets } from '../platform/flagAssets';

interface FlagProps {
  code: CountryCode;
  /** Accessible label. For quiz flags this must NOT reveal the answer. */
  label: string;
  width?: number;
}

/** Bundled flag image (SVG compiled into the app — works offline). */
export function Flag({ code, label, width = 300 }: FlagProps) {
  const Svg = flagAssets[code];
  const height = (width * 3) / 4;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      testID={`flag-${code}`}
      style={{
        width,
        height,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3,
      }}
    >
      {Svg ? <Svg width={width} height={height} preserveAspectRatio="xMidYMid slice" /> : null}
    </View>
  );
}
