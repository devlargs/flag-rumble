import { expect, test } from '@playwright/test';
import { battleEnabled, createRoom, expectAccessible, joinRoom, newPlayer, playBattle } from './battle-support';

test.describe('1v1 battle: results and rematch (Story 3)', () => {
  test.skip(!battleEnabled, 'needs local Supabase (BATTLE_E2E=1)');
  test.setTimeout(180_000);

  test('tie on both screens, rematch, then a friend leaving is shown', async ({ browser }) => {
    const host = await newPlayer(browser);
    const guest = await newPlayer(browser);
    const code = await createRoom(host, 'Ana');
    await joinRoom(guest, code, 'Mia');
    await host.getByRole('button', { name: 'Start battle!' }).click();

    // Both miss every flag: 0–0 is a tie.
    await playBattle(host, guest, () => false, () => false);
    const tie = "It's a tie! You both did great!";
    await expect(host.getByText(tie)).toBeVisible();
    await expect(guest.getByText(tie)).toBeVisible();
    await expectAccessible(host);
    for (const page of [host, guest]) {
      await expect(page.getByText('0 out of 10')).toHaveCount(2);
      await expect(page.getByText(/Guest$/)).toHaveCount(2);
    }

    // Rematch starts a new battle.
    await host.getByRole('button', { name: 'Rematch' }).click();
    await expect(host.getByText('Waiting for Mia…')).toBeVisible();
    await guest.getByRole('button', { name: 'Rematch' }).click();
    await expect(guest.getByText('Question 1 of 10').first()).toBeVisible({ timeout: 15_000 });

    await playBattle(host, guest, () => true, () => false);
    await expect(host.getByText('You won! Great flags!')).toBeVisible();
    await expect(guest.getByText('Ana won this one!')).toBeVisible();

    // Ana asks for another one, Mia goes home: Ana is told.
    await host.getByRole('button', { name: 'Rematch' }).click();
    await guest.getByRole('link', { name: 'Home' }).click();
    await expect(host.getByText('Your friend left the room.')).toBeVisible({ timeout: 15_000 });
    await expect(host.getByRole('link', { name: 'New battle' })).toBeVisible();
  });
});
