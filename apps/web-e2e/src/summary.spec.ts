import { expect, test, type Page } from '@playwright/test';
import { next, pickCorrect, pickWrong, startRound } from './support';

async function playPattern(page: Page, misses: number[]): Promise<string[]> {
  await startRound(page);
  const missed: string[] = [];
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(`Question ${i + 1} of 10`)).toBeVisible();
    if (misses.includes(i)) missed.push(await pickWrong(page));
    else await pickCorrect(page);
    await next(page);
  }
  await expect(page.getByRole('heading', { name: /Round done/ })).toBeVisible();
  return missed;
}

test.describe('User Story 4 — end-of-round summary', () => {
  test('lists exactly the missed flags with names (FR-020, FR-021)', async ({ page }) => {
    const missed = await playPattern(page, [1, 4, 8]);
    await expect(page.getByRole('heading', { name: 'Round done, Mia!' })).toBeVisible();
    await expect(page.getByTestId('correct-count')).toHaveText('You got 7 out of 10!');
    const shown = await page.getByTestId('missed-list').locator('li').evaluateAll((els) =>
      els.map((e) => e.getAttribute('data-country')),
    );
    expect(shown).toEqual(missed);
    for (const code of missed) {
      await expect(page.locator(`li[data-country="${code}"] img`)).toBeVisible();
    }
  });

  test('perfect round celebrates and shows no list', async ({ page }) => {
    await playPattern(page, []);
    await expect(page.getByTestId('summary-message')).toContainText('Perfect round');
    await expect(page.getByTestId('missed-list')).toHaveCount(0);
  });

  test('0 correct is still encouraging', async ({ page }) => {
    await playPattern(page, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    await expect(page.getByTestId('summary-message')).toContainText('Every flag you see helps you learn');
    await expect(page.locator('main')).not.toContainText(/\b(wrong|fail|bad|lose)\b/i);
  });

  test('Play Again keeps settings; Change game returns to start (FR-022)', async ({ page }) => {
    await playPattern(page, [0]);
    await page.getByRole('button', { name: 'Play again' }).click();
    await expect(page.getByText('Question 1 of 10')).toBeVisible();
    for (let i = 0; i < 10; i++) {
      await pickCorrect(page);
      await next(page);
    }
    await page.getByRole('button', { name: 'Change game' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByLabel('Your name')).toHaveValue('Mia');
  });
});
