import { expect, test } from '@playwright/test';
import { answer, battleEnabled, expectAccessible, createRoom, flagCode, joinRoom, newPlayer, runSweep } from './battle-support';

test.describe('1v1 battle: play (Story 2)', () => {
  test.skip(!battleEnabled, 'needs local Supabase (BATTLE_E2E=1)');
  test.describe.configure({ mode: 'serial' });

  test('both see the same questions and reveals; rematch', async ({ browser }) => {
    test.setTimeout(180_000);
    const host = await newPlayer(browser);
    const guest = await newPlayer(browser);
    const code = await createRoom(host, 'Ana');
    await joinRoom(guest, code, 'Mia');
    await host.getByRole('button', { name: 'Start battle!' }).click();

    for (let i = 1; i <= 10; i++) {
      await expect(host.getByText(`Question ${i} of 10`).first()).toBeVisible({ timeout: 15_000 });
      const [a, b] = await Promise.all([flagCode(host), flagCode(guest)]);
      expect(a).toBe(b);
      if (i === 1) await expectAccessible(host);
      await answer(host, true);
      await expect(host.getByText('Waiting for Mia…')).toBeVisible();
      await expect(guest.getByText('Answered')).toBeVisible();
      await answer(guest, i % 2 === 0);
      await expect(host.getByText(/^This is /)).toBeVisible();
      await expect(guest.getByText(/^This is /)).toBeVisible();
      if (i === 1) await expectAccessible(guest);
    }

    await expect(host.getByText('You won! Great flags!')).toBeVisible({ timeout: 15_000 });
    await expect(guest.getByText('Ana won this one!')).toBeVisible();
    await expect(guest.getByText('Flags to learn')).toBeVisible();

    await guest.getByRole('button', { name: 'Rematch' }).click();
    await expect(host.getByText('Wants a rematch!')).toBeVisible();
    await host.getByRole('button', { name: 'Rematch' }).click();
    await expect(host.getByText('Question 1 of 10').first()).toBeVisible({ timeout: 15_000 });
  });

  test('a time-out, a 15 s offline rejoin, then a 35 s offline forfeit', async ({ browser }) => {
    test.setTimeout(240_000);
    const host = await newPlayer(browser);
    const guest = await newPlayer(browser);
    const code = await createRoom(host, 'Ana');
    await joinRoom(guest, code, 'Mia');
    await host.getByRole('button', { name: 'Start battle!' }).click();

    // Question 1: nobody answers; the server still reveals it when time is up.
    await expect(host.getByText('Question 1 of 10').first()).toBeVisible({ timeout: 15_000 });
    await expect(host.getByText(/^This is /)).toBeVisible({ timeout: 30_000 });
    await expect(guest.getByText(/^This is /)).toBeVisible();

    // Question 2: Mia drops for 15 s and comes back into the same battle.
    await expect(host.getByText('Question 2 of 10').first()).toBeVisible({ timeout: 15_000 });
    await guest.context().setOffline(true);
    await expect(host.getByText('Mia is reconnecting…')).toBeVisible({ timeout: 20_000 });
    await guest.waitForTimeout(15_000 - 10_000);
    await guest.context().setOffline(false);
    await expect(host.getByText('Mia is reconnecting…')).toBeHidden({ timeout: 20_000 });
    await expect(guest.getByText(/Question \d+ of 10/).first()).toBeVisible({ timeout: 20_000 });
    await expect(guest.getByRole('heading', { name: 'Battle done!' })).toBeHidden();

    // Mia drops for 35 s: Ana wins by forfeit.
    await guest.context().setOffline(true);
    await expect(host.getByText('Your friend had to leave.')).toBeVisible({ timeout: 60_000 });
    await guest.context().setOffline(false);
    await expect(guest.getByRole('heading', { name: 'Battle done!' })).toBeVisible({ timeout: 20_000 });
  });

  test('both players offline: the battle is cancelled by the sweep', async ({ browser }) => {
    test.setTimeout(180_000);
    const host = await newPlayer(browser);
    const guest = await newPlayer(browser);
    const code = await createRoom(host, 'Ana');
    await joinRoom(guest, code, 'Mia');
    await host.getByRole('button', { name: 'Start battle!' }).click();
    await expect(host.getByText('Question 1 of 10').first()).toBeVisible({ timeout: 15_000 });

    await Promise.all([host.context().setOffline(true), guest.context().setOffline(true)]);
    await host.waitForTimeout(35_000);
    await runSweep();
    await Promise.all([host.context().setOffline(false), guest.context().setOffline(false)]);
    await expect(host.getByText('This battle ended. Start a new one?')).toBeVisible({ timeout: 20_000 });
    await expect(guest.getByText('This battle ended. Start a new one?')).toBeVisible({ timeout: 20_000 });
  });
});
