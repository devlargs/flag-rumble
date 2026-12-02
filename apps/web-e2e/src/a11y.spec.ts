import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { currentAnswer, next, pickCorrect, pickWrong, startRound } from './support';

async function expectNoSeriousViolations(page: Page) {
  // Let one-off entrance animations finish so contrast is measured on the settled UI
  // (the mascot's endless wave is skipped).
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

test.describe('Accessibility (constitution VI, FR-016, FR-027)', () => {
  test('axe: Start, question, feedback and summary have no serious violations', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Your name').fill('Mia');
    await expectNoSeriousViolations(page);

    await startRound(page);
    await expectNoSeriousViolations(page);

    await pickWrong(page);
    await expectNoSeriousViolations(page);
    await next(page);

    for (let i = 1; i < 10; i++) {
      await pickCorrect(page);
      await next(page);
    }
    await expect(page.getByTestId('missed-list')).toBeVisible();
    await expectNoSeriousViolations(page);
  });

  test('a full round can be played with the keyboard only', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Your name').fill('Kai');
    await page.keyboard.press('Enter');
    for (let i = 0; i < 10; i++) {
      await expect(page.getByText(`Question ${i + 1} of 10`)).toBeVisible();
      const answer = await currentAnswer(page);
      const target = page.locator(`button[data-country="${answer}"]`);
      for (let tabs = 0; tabs < 12; tabs++) {
        if (await target.evaluate((el) => el === document.activeElement)) break;
        await page.keyboard.press('Tab');
      }
      await expect(target).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('button', { name: /Next/ })).toBeFocused();
      await page.keyboard.press('Enter');
    }
    await expect(page.getByTestId('correct-count')).toHaveText('You got 10 out of 10!');
  });

  test('flag labels never reveal the answer to screen readers', async ({ page }) => {
    await startRound(page);
    const answer = await currentAnswer(page);
    const flag = page.locator('main img[data-country]').first();
    await expect(flag).toHaveAttribute('alt', 'Flag, question 1 of 10');
    await expect(flag).not.toHaveAttribute('alt', new RegExp(answer));
  });

  test('at 200% zoom all four answers stay visible without horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 900 });
    await startRound(page);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    const buttons = page.locator('button[data-country]');
    await expect(buttons).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      await buttons.nth(i).scrollIntoViewIfNeeded();
      await expect(buttons.nth(i)).toBeVisible();
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });

  test('tap targets are at least 48px and answers at least 64px tall', async ({ page }) => {
    await startRound(page);
    for (const box of await page.locator('button[data-country]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
      expect(box).toBeGreaterThanOrEqual(64);
    }
    for (const h of await page.locator('button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
      expect(h).toBeGreaterThanOrEqual(48);
    }
  });
});
