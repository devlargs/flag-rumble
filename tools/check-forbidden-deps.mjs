#!/usr/bin/env node
// Constitution III: no ads, trackers/analytics SDKs or open chat services in the product.
import { readFileSync } from 'node:fs';

const manifests = ['package.json', 'apps/mobile/package.json'];
const forbidden = [
  /^@?google-mobile-ads/, /admob/, /^react-native-google-mobile-ads$/, /applovin/, /unity-ads/, /ironsource/,
  /^@?segment/, /^@?amplitude/, /^mixpanel/, /^@?firebase\/analytics/, /^@react-native-firebase\/analytics/,
  /^posthog/, /^@?sentry\/.*replay/, /^@?datadog/, /^@?fullstory/, /^@?hotjar/, /^react-ga/, /^@vercel\/analytics/,
  /^expo-tracking-transparency$/, /^expo-ads/, /facebook/, /^@?appsflyer/, /^@?adjust/, /^branch-sdk/,
  /^stream-chat/, /^@?sendbird/, /^react-native-gifted-chat$/, /^@?twilio/,
];

const hits = [];
for (const file of manifests) {
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  for (const section of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    for (const name of Object.keys(pkg[section] ?? {})) {
      if (forbidden.some((re) => re.test(name))) hits.push(`${file} → ${section} → ${name}`);
    }
  }
}

if (hits.length) {
  console.error('Forbidden dependencies (constitution III — no ads, trackers or open chat):\n' + hits.join('\n'));
  process.exit(1);
}
console.log('No forbidden dependencies.');
