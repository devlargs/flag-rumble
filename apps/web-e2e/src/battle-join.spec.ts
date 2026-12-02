import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { COUNTRIES } from '@flag-rumble/flag-data';
import { battleEnabled, createRoom, joinRoom, newPlayer, playBattle } from './battle-support';

test.describe('1v1 battle: rooms (Story 1, 4)', () => {
  test.skip(!battleEnabled, 'needs local Supabase (BATTLE_E2E=1)');

  test('create, join by code and by link, full room, bad code, leaving', async ({ browser }) => {
    const host = await newPlayer(browser);
    const guest = await newPlayer(browser);
    const third = await newPlayer(browser);

    const code = await createRoom(host, 'Ana');
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
    await expect(host.getByRole('button', { name: 'Waiting for your friend…' })).toBeDisabled();

    // join by link with the same nickname: each sees "You"
    await joinRoom(guest, code, 'Ana', true);
    await expect(guest.getByText('You', { exact: true })).toBeVisible();
    await expect(host.getByText('Ana is here!')).toBeVisible();
    await expect(host.getByRole('button', { name: 'Start battle!' })).toBeEnabled();
    await expect(guest.getByText('Your friend picks')).toBeVisible();

    // host settings show on the guest's screen
    await host.getByRole('button', { name: 'Europe' }).click();
    await host.getByRole('button', { name: /Hard/ }).click();
    await expect(guest.getByText(/Europe · Hard/)).toBeVisible();

    // third player
    await joinRoom(third, code, 'Leo');
    await expect(third.getByText('This battle is full.')).toBeVisible();

    // bad code
    await joinRoom(third, 'ZZZZZZ', 'Leo');
    await expect(third.getByText("We can't find that battle. Check the code!")).toBeVisible();

    const axe = await new AxeBuilder({ page: host }).analyze();
    expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    // guest leaves → host told, code still works
    await guest.getByRole('button', { name: 'Leave' }).click();
    await expect(host.getByText('Ana left. Share the code again!')).toBeVisible();
    await joinRoom(third, code, 'Leo');
    await expect(host.getByText('Leo is here!')).toBeVisible();

    // host leaves → guest told
    await host.getByRole('button', { name: 'Leave' }).click();
    await expect(third.getByText('The battle was closed.')).toBeVisible();
  });

  test('host picks Europe / Hard; the guest sees it and every flag is European', async ({ browser }) => {
    test.setTimeout(180_000);
    const european = new Set(COUNTRIES.filter((c) => c.region === 'Europe').map((c) => c.code));
    const host = await newPlayer(browser);
    const guest = await newPlayer(browser);
    const code = await createRoom(host, 'Ana');
    await joinRoom(guest, code, 'Mia');
    await expect(host.getByText('Mia is here!')).toBeVisible();

    await host.locator('button[data-region="Europe"]').click();
    await host.locator('button[data-difficulty="hard"]').click();
    await expect(host.locator('button[data-difficulty="hard"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(guest.getByText('Europe · Hard')).toBeVisible({ timeout: 10_000 });
    await expect(guest.getByText('Your friend picks')).toBeVisible();

    await host.getByRole('button', { name: 'Start battle!' }).click();
    const seen: string[] = [];
    await playBattle(host, guest, () => true, () => true, (flag) => seen.push(flag));
    expect(seen).toHaveLength(10);
    for (const flag of seen) expect(european.has(flag)).toBe(true);
  });
});
