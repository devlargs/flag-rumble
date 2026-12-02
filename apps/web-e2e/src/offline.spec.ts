import { expect, test } from '@playwright/test';
import { next, pickCorrect, startRound } from './support';

test.describe('Offline solo play (FR-023, SC-007)', () => {
  test('after one visit, a full round works with the network off', async ({ page, context }) => {
    await page.goto('/');
    // Wait until the service worker controls the page and has precached everything.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
      }
    });
    await page.evaluate(async () => {
      const deadline = Date.now() + 15_000;
      while (Date.now() < deadline) {
        const keys = await caches.keys();
        let flags = 0;
        for (const k of keys) {
          const reqs = await (await caches.open(k)).keys();
          flags += reqs.filter((r) => new URL(r.url).pathname.startsWith('/flags/')).length;
        }
        if (flags >= 195) return;
        await new Promise((r) => setTimeout(r, 250));
      }
      throw new Error('flags were not precached');
    });

    await context.setOffline(true);
    await page.reload();

    await startRound(page, 'Offline');
    for (let i = 0; i < 10; i++) {
      await expect(page.getByText(`Question ${i + 1} of 10`)).toBeVisible();
      const img = page.locator('main img[data-country]').first();
      await expect(img).toBeVisible();
      await expect
        .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
        .toBe(true);
      await pickCorrect(page);
      await next(page);
    }
    await expect(page.getByTestId('correct-count')).toHaveText('You got 10 out of 10!');
  });
});
