import { expect, test } from '@playwright/test';
import { startRound } from './support';

test('hiding the tab pauses the timer and resumes with the same time left', async ({ page }) => {
  await page.clock.install();
  await startRound(page);
  await page.clock.runFor(5_000);
  await expect(page.getByRole('timer')).toHaveAccessibleName('15 seconds left');

  const setHidden = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);

  await setHidden(true);
  await page.clock.runFor(60_000);
  await setHidden(false);
  await page.clock.runFor(200);

  await expect(page.getByRole('timer')).toHaveAccessibleName('15 seconds left');
  await expect(page.getByRole('status')).toHaveCount(0); // did not time out while hidden
});
