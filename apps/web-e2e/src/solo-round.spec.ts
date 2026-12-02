import { expect, test } from '@playwright/test';
import { answerButtons, currentAnswer, next, pickCorrect, pickWrong, startRound } from './support';

test.describe('User Story 1 — play a 10-question round', () => {
  test('full round: right, wrong, time-out, auto-advance, no repeats, final score', async ({ page }) => {
    await page.clock.install();
    await startRound(page);

    const seen = new Set<string>();
    for (let i = 0; i < 10; i++) {
      await expect(page.getByText(`Question ${i + 1} of 10`)).toBeVisible();
      await expect(answerButtons(page)).toHaveCount(4);
      await expect(page.getByRole('timer')).toBeVisible();

      const answer = await currentAnswer(page);
      expect(seen.has(answer), `flag ${answer} repeated`).toBe(false);
      seen.add(answer);

      if (i === 2) {
        await pickWrong(page);
        // Gentle message that reveals the correct country; no shaming words (FR-015, FR-017).
        const status = page.getByRole('status');
        await expect(status).toBeVisible();
        await expect(status).not.toContainText(/\b(wrong|fail|bad)\b/i);
        await expect(page.locator(`button[data-country="${answer}"]`)).toHaveAttribute('data-state', 'answer');
      } else if (i === 5) {
        await page.clock.runFor(20_500); // let the timer run out (FR-010)
        await expect(page.getByRole('status')).toBeVisible();
        await expect(page.locator(`button[data-country="${answer}"]`)).toHaveAttribute('data-state', 'answer');
      } else {
        await pickCorrect(page);
        await expect(page.locator(`button[data-country="${answer}"]`)).toHaveAttribute('data-state', 'correct');
      }

      // Only the first answer counts (FR-011).
      await expect(answerButtons(page).first()).toBeDisabled();

      if (i % 2 === 0) await next(page);
      else await page.clock.runFor(3_100); // auto-advance after 3 s (FR-019)
    }

    await expect(page.getByRole('heading', { name: /Round done/ })).toBeVisible();
    await expect(page.getByTestId('final-score')).toContainText('points');
  });

  test('nickname is remembered and prefilled after reload (FR-002)', async ({ page }) => {
    await startRound(page, 'Zoë');
    await page.reload();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByLabel('Your name')).toHaveValue('Zoë');
  });

  test('Play stays disabled until the nickname is valid', async ({ page }) => {
    await page.goto('/');
    const play = page.getByRole('button', { name: 'Play!' });
    await page.getByLabel('Your name').fill('');
    await expect(play).toBeDisabled();
    await page.getByLabel('Your name').fill('a@b');
    await expect(page.getByText('Use letters and numbers in your name.')).toBeVisible();
    await expect(play).toBeDisabled();
    await page.getByLabel('Your name').fill('Leo');
    await expect(play).toBeEnabled();
  });

  test('Stop returns to the start screen without a penalty message', async ({ page }) => {
    await startRound(page);
    await page.getByRole('button', { name: 'Stop' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('button', { name: 'Play!' })).toBeVisible();
  });
});
