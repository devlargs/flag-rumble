import { expect, test, type Page } from '@playwright/test';
import { battleEnabled, createRoom, flagCode, joinRoom, newPlayer } from './battle-support';

async function answer(page: Page, right: boolean) {
  const code = await flagCode(page);
  const sel = right ? `main button[data-country="${code}"]` : `main button[data-country]:not([data-country="${code}"])`;
  await page.locator(sel).first().click();
}

test.describe('1v1 battle: play and results (Stories 2, 3)', () => {
  test.skip(!battleEnabled, 'needs local Supabase (BATTLE_E2E=1)');
  test.setTimeout(180_000);

  test('both see the same questions and the same result; rematch', async ({ browser }) => {
    const host = await newPlayer(browser);
    const guest = await newPlayer(browser);
    const code = await createRoom(host, 'Ana');
    await joinRoom(guest, code, 'Mia');
    await host.getByRole('button', { name: 'Start battle!' }).click();

    for (let i = 1; i <= 10; i++) {
      await expect(host.getByText(`Question ${i} of 10`).first()).toBeVisible({ timeout: 15_000 });
      const [a, b] = await Promise.all([flagCode(host), flagCode(guest)]);
      expect(a).toBe(b);
      await answer(host, true);
      await expect(host.getByText('Waiting for Mia…')).toBeVisible();
      await expect(guest.getByText('Answered')).toBeVisible();
      await answer(guest, i % 2 === 0);
      await expect(host.getByText(/^This is /)).toBeVisible();
    }

    await expect(host.getByText('You won! Great flags!')).toBeVisible({ timeout: 15_000 });
    await expect(guest.getByText('Ana won this one!')).toBeVisible();
    await expect(guest.getByText('Flags to learn')).toBeVisible();

    await guest.getByRole('button', { name: 'Rematch' }).click();
    await expect(host.getByText('Wants a rematch!')).toBeVisible();
    await host.getByRole('button', { name: 'Rematch' }).click();
    await expect(host.getByText('Question 1 of 10').first()).toBeVisible({ timeout: 15_000 });
  });
});
