#!/usr/bin/env node
// Run Flag Rumble on a platform.
//   pnpm app            → pick from a menu
//   pnpm app web        → web dev server (http://localhost:3000)
//   pnpm app web:prod   → production web build + server (offline support on)
//   pnpm app ios        → build + launch on the iOS Simulator
//   pnpm app android    → build + launch on an Android emulator/device
//   pnpm app mobile     → Expo dev server only (for an already-installed dev build)
// Extra arguments are passed through, e.g. `pnpm app ios --device "iPhone 17 Pro"`.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

const TARGETS = {
  web: { nx: ['dev', 'web'], about: 'Web dev server (http://localhost:3000)' },
  'web:prod': { nx: ['run', 'web:start'], about: 'Web production build + server, works offline' },
  ios: { nx: ['run', 'mobile:run-ios'], about: 'iOS Simulator (needs Xcode)' },
  android: { nx: ['run', 'mobile:run-android'], about: 'Android emulator/device (needs Android SDK)' },
  mobile: { nx: ['run', 'mobile:start'], about: 'Expo dev server only' },
};

const names = Object.keys(TARGETS);

function usage() {
  console.log('Usage: pnpm app <target> [extra args]\n');
  for (const name of names) console.log(`  ${name.padEnd(9)} ${TARGETS[name].about}`);
}

async function pick() {
  console.log('Where do you want to run Flag Rumble?\n');
  names.forEach((name, i) => console.log(`  ${i + 1}) ${name.padEnd(9)} ${TARGETS[name].about}`));
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question('\nChoose 1-' + names.length + ': ')).trim();
  rl.close();
  return names[Number(answer) - 1] ?? answer;
}

let [target, ...extra] = process.argv.slice(2);
if (target === '--help' || target === '-h') {
  usage();
  process.exit(0);
}
if (!target) {
  if (!process.stdin.isTTY) {
    usage();
    process.exit(1);
  }
  target = await pick();
}

const chosen = TARGETS[target];
if (!chosen) {
  console.error(`Unknown target "${target}".\n`);
  usage();
  process.exit(1);
}

const args = ['exec', 'nx', ...chosen.nx, ...(extra.length ? ['--', ...extra] : [])];
console.log(`\n▶ pnpm ${args.join(' ')}\n`);
const child = spawn('pnpm', args, { stdio: 'inherit' });
child.on('exit', (code, signal) => process.exit(signal ? 1 : (code ?? 0)));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
