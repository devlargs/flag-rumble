#!/usr/bin/env node
// Constitution VIII: branch names follow https://conventionalbranch.org
import { execSync } from 'node:child_process';

const branch =
  process.argv[2] ?? execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();

const trunk = /^(main|master|develop|staging)$/;
const pattern = /^(feature|feat|bugfix|fix|hotfix|release|chore)\/[a-z0-9]+(?:[-.][a-z0-9]+)*$/;

if (trunk.test(branch) || pattern.test(branch)) process.exit(0);

console.error(
  `Branch "${branch}" does not follow conventionalbranch.org.\n` +
    'Use <type>/<description>, e.g. feature/royal-rumble-lobby or bugfix/timer-drift\n' +
    '(types: feature, feat, bugfix, fix, hotfix, release, chore; lowercase, hyphen-separated).',
);
process.exit(1);
