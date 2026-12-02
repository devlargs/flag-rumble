import { flagFileName, type CountryCode } from '@flag-rumble/flag-data';

interface FlagProps {
  code: CountryCode;
  /** Accessible label. For quiz flags this must NOT reveal the answer. */
  label: string;
  size?: 'large' | 'small';
}

/** Bundled flag image served from /flags (copied from libs/flag-data at build). */
export function Flag({ code, label, size = 'large' }: FlagProps) {
  const width = size === 'large' ? 320 : 120;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static local SVGs; precached for offline
    <img
      src={`/flags/${flagFileName(code)}`}
      alt={label}
      width={width}
      height={(width * 3) / 4}
      data-country={code}
      style={{
        width: '100%',
        maxWidth: width,
        height: 'auto',
        aspectRatio: '4 / 3',
        borderRadius: 12,
        boxShadow: '0 2px 10px rgb(0 0 0 / 0.15)',
        background: '#fff',
      }}
      draggable={false}
    />
  );
}
