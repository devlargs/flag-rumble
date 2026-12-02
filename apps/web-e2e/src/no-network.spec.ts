import { expect, test } from '@playwright/test';
import { next, pickCorrect, startRound } from './support';

test('solo play makes no requests to other servers (constitution III, V)', async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? 'http://127.0.0.1:3000').origin;
  const external: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.protocol.startsWith('http') && url.origin !== origin) external.push(req.url());
  });
  await startRound(page);
  for (let i = 0; i < 10; i++) {
    await pickCorrect(page);
    await next(page);
  }
  await expect(page.getByTestId('final-score')).toBeVisible();
  expect(external).toEqual([]);
});
