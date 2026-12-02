import { flagFileName, type CountryCode } from '@flag-rumble/flag-data';

interface FlagProps {
  code: CountryCode;
  /** Accessible label. For quiz flags this must NOT reveal the answer. Empty = decorative. */
  label: string;
  size?: 'large' | 'small';
  className?: string;
}

/** Bundled flag image served from /flags (copied from libs/flag-data at build). */
export function Flag({ code, label, size = 'large', className }: FlagProps) {
  const width = size === 'large' ? 360 : 160;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static local SVGs; precached for offline
    <img
      src={`/flags/${flagFileName(code)}`}
      alt={label}
      width={width}
      height={(width * 3) / 4}
      data-country={code}
      className={className}
      style={{
        display: 'block',
        width: '100%',
        maxWidth: width,
        height: 'auto',
        aspectRatio: '4 / 3',
        objectFit: 'cover',
        borderRadius: size === 'large' ? 18 : 12,
        boxShadow: '0 0 0 3px var(--color-surface), 0 10px 24px -12px var(--color-shadow)',
        background: 'var(--color-surface)',
      }}
      draggable={false}
    />
  );
}
