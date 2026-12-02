import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Adds universal links (iPhone) and app links (Android) for share links like
 * https://<site>/join/<CODE> (FR-002a) and the account email links
 * (/account/confirmed, /account/reset). The static settings stay in app.json.
 * Links are only added for a real https site; local dev uses the flagrumble:// scheme.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const origin = process.env['EXPO_PUBLIC_WEB_ORIGIN'] ?? '';
  const host = origin.startsWith('https://') ? new URL(origin).host : null;
  const base = config as ExpoConfig;
  if (!host) return base;
  return {
    ...base,
    ios: { ...base.ios, associatedDomains: [`applinks:${host}`] },
    android: {
      ...base.android,
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: [
            { scheme: 'https', host, pathPrefix: '/join' },
            { scheme: 'https', host, pathPrefix: '/battle' },
            { scheme: 'https', host, pathPrefix: '/account/confirmed' },
            { scheme: 'https', host, pathPrefix: '/account/reset' },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
  };
};
