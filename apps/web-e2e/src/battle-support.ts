import { expect, type Browser, type Page } from '@playwright/test';

/** Battle tests need local Supabase (`supabase start` + `functions serve`) and BATTLE_E2E=1. */
export const battleEnabled = Boolean(process.env['BATTLE_E2E']);

export async function newPlayer(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  return context.newPage();
}

/** Host creates a room; returns the 6-character code. */
export async function createRoom(page: Page, nickname: string): Promise<string> {
  await page.goto('/battle');
  await page.getByLabel('Your name').fill(nickname);
  await page.getByRole('button', { name: 'Battle a Friend' }).click();
  const code = page.getByLabel(/^Room code: /);
  await expect(code).toBeVisible({ timeout: 15_000 });
  return ((await code.textContent()) ?? '').replace(/\s+/g, '');
}

export async function joinRoom(page: Page, code: string, nickname: string, viaLink = false): Promise<void> {
  await page.goto(viaLink ? `/join/${code}` : '/join');
  if (!viaLink) await page.getByLabel('Room code').fill(code);
  await page.getByLabel('Your name').fill(nickname);
  await page.getByRole('button', { name: 'Join!' }).click();
}

/** The flag on screen is the question; tests read it from the element (not exposed to screen readers). */
export async function flagCode(page: Page): Promise<string> {
  const img = page.locator('main img[data-country]').first();
  await expect(img).toBeVisible({ timeout: 10_000 });
  return (await img.getAttribute('data-country')) ?? '';
}
