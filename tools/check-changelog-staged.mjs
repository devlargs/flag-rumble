#!/usr/bin/env node
// Constitution VIII: every commit updates CHANGELOG.md under ## [Unreleased].
import { execSync } from 'node:child_process';

const staged = execSync('git diff --cached --name-only', { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);

if (staged.length === 0 || staged.includes('CHANGELOG.md')) process.exit(0);

console.error(
  'CHANGELOG.md is not staged. Add an entry under "## [Unreleased]" for this commit ' +
    '(constitution principle VIII).',
);
process.exit(1);
