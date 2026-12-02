import { expect, type Page } from '@playwright/test';

/** Open the Start screen, type a nickname and press Play. */
export async function startRound(page: Page, nickname = 'Mia') {
  await page.goto('/');
  await page.getByLabel('Your name').fill(nickname);
  await page.getByRole('button', { name: 'Play!' }).click();
  await expect(page.getByText('Question 1 of 10')).toBeVisible();
}

/** The current question's answer, read from the flag element (not exposed to screen readers). */
export async function currentAnswer(page: Page): Promise<string> {
  const code = await page.locator('main img[data-country]').first().getAttribute('data-country');
  if (!code) throw new Error('No flag on screen');
  return code;
}

export function answerButtons(page: Page) {
  return page.locator('button[data-country]');
}

export async function pickCorrect(page: Page) {
  const code = await currentAnswer(page);
  await page.locator(`button[data-country="${code}"]`).click();
  return code;
}

export async function pickWrong(page: Page) {
  const code = await currentAnswer(page);
  await page.locator(`button[data-country]:not([data-country="${code}"])`).first().click();
  return code;
}

export async function next(page: Page) {
  await page.getByRole('button', { name: /Next/ }).click();
}
