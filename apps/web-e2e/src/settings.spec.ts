import { expect, test } from '@playwright/test';
import { COUNTRIES as countries } from '@flag-rumble/flag-data';
import { answerButtons, currentAnswer, next, pickCorrect } from './support';

const european = new Set(countries.filter((c) => c.region === 'Europe').map((c) => c.code));

test.describe('User Story 3 — region, difficulty and Relaxed', () => {
  test('World and Easy are preselected, Relaxed is off', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('button[data-region="World"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('button[data-difficulty="easy"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('switch', { name: /No timer/ })).not.toBeChecked();
  });

  test('Europe + Hard only shows European flags and choices (FR-007)', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Your name').fill('Mia');
    await page.locator('button[data-region="Europe"]').click();
    await page.locator('button[data-difficulty="hard"]').click();
    await page.getByRole('button', { name: 'Play!' }).click();
    for (let i = 0; i < 10; i++) {
      await expect(page.getByText(`Question ${i + 1} of 10`)).toBeVisible();
      expect(european.has(await currentAnswer(page))).toBe(true);
      for (const code of await answerButtons(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-country')))) {
        expect(european.has(code ?? '')).toBe(true);
      }
      await pickCorrect(page);
      await next(page);
    }
  });

  test('Relaxed shows no timer, never times out and keeps settings (FR-009a)', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.getByLabel('Your name').fill('Mia');
    await page.locator('button[data-region="Asia"]').click();
    await page.getByRole('switch', { name: /No timer/ }).check();
    await page.getByRole('button', { name: 'Play!' }).click();

    await expect(page.getByText('Question 1 of 10')).toBeVisible();
    await expect(page.getByRole('timer')).toHaveCount(0);
    await page.clock.runFor(120_000);
    await expect(page.getByRole('status')).toHaveCount(0); // still waiting for an answer
    await pickCorrect(page);
    await expect(page.getByRole('status')).toContainText('+100');

    await page.reload();
    await expect(page.locator('button[data-region="Asia"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('switch', { name: /No timer/ })).toBeChecked();
  });
});
