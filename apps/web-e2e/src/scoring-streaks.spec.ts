import { expect, test, type Page } from '@playwright/test';
import { next, pickCorrect, pickWrong, startRound } from './support';

async function playAllCorrect(page: Page, waitMs: number): Promise<number> {
  await page.clock.install();
  await startRound(page);
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(`Question ${i + 1} of 10`)).toBeVisible();
    if (waitMs) await page.clock.runFor(waitMs);
    await pickCorrect(page);
    await next(page);
  }
  const text = (await page.getByTestId('final-score').textContent()) ?? '';
  return Number(text.replace(/\D/g, ''));
}

test.describe('User Story 2 — speed scoring and streaks', () => {
  test('faster correct answers score more (FR-012, SC-008)', async ({ browser }) => {
    const fast = await playAllCorrect(await browser.newPage(), 0);
    const slow = await playAllCorrect(await browser.newPage(), 12_000);
    expect(fast).toBeGreaterThan(slow);
    expect(fast).toBeLessThanOrEqual(2000);
    expect(slow).toBeGreaterThanOrEqual(1000);
  });

  test('celebrates 3 in a row, then resets quietly after a miss (FR-013, FR-014)', async ({ page }) => {
    await startRound(page);
    await pickCorrect(page);
    await next(page);
    await pickCorrect(page);
    await expect(page.getByTestId('streak-badge')).toContainText('2 in a row');
    await next(page);
    await pickCorrect(page);
    await expect(page.getByTestId('celebration')).toBeVisible();
    await expect(page.getByRole('status')).toContainText('3 in a row');
    await next(page);

    await pickWrong(page);
    await expect(page.getByTestId('celebration')).toHaveCount(0);
    await expect(page.getByTestId('streak-badge')).toHaveCount(0);
    await expect(page.getByRole('status')).not.toContainText(/\b(streak|lost|wrong|fail)\b/i);
  });
});
