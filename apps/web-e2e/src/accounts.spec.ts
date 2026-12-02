import { expect, test, type Page } from '@playwright/test';
import { battleEnabled, createRoom, emailLink, expectAccessible, joinRoom, newPlayer, playBattle } from './battle-support';

const PASSWORD = 'flags-are-fun-42';

async function battle(host: Page, guest: Page): Promise<void> {
  const code = await createRoom(host, 'Ana');
  await joinRoom(guest, code, 'Mia');
  await host.getByRole('button', { name: 'Start battle!' }).click();
  await playBattle(host, guest, () => true, () => false);
}

test.describe('Optional accounts (Story 5)', () => {
  test.skip(!battleEnabled, 'needs local Supabase + Mailpit (BATTLE_E2E=1)');
  test.setTimeout(300_000);

  test('13+ gate, play before confirming, confirm, saved history, delete', async ({ browser }) => {
    const email = `ana-${Date.now()}@example.com`;
    const ana = await newPlayer(browser);
    const mia = await newPlayer(browser);

    // Sign up: the 13+ box gates the button.
    await ana.goto('/account');
    await ana.getByRole('tab', { name: 'Make an account' }).click();
    await expect(ana.getByText('Accounts are for players 13 and older')).toBeVisible();
    await ana.getByLabel('Email').fill(email);
    await ana.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await ana.getByLabel('Your name').fill('Ana');
    const create = ana.getByRole('button', { name: 'Create account' });
    await expect(create).toBeDisabled();
    await expectAccessible(ana);
    await ana.getByLabel("I'm 13 or older").check();
    await create.click();
    await expect(ana.getByText('Check your email to save your battles')).toBeVisible({ timeout: 15_000 });

    // Play before confirming: allowed, not saved.
    await battle(ana, mia);
    await expect(ana.getByText('Confirm your email to save battles')).toBeVisible();
    await expect(mia.getByText('Saved to your battles')).toBeHidden();

    // Confirm from the email.
    await ana.goto(await emailLink(email, 'verify'));
    await expect(ana.getByText('Your email is confirmed!')).toBeVisible({ timeout: 15_000 });

    // Logged-in player vs guest: saved for Ana only.
    await battle(ana, mia);
    await expect(ana.getByText('Saved to your battles')).toBeVisible();
    await expect(mia.getByText(/Player$/)).toBeVisible();
    await expect(mia.getByText('Saved to your battles')).toBeHidden();

    // History: the opponent's nickname, never an email.
    await ana.goto('/account');
    await expect(ana.getByText(email)).toBeVisible({ timeout: 15_000 });
    const history = ana.getByRole('listitem').filter({ hasText: 'vs Mia' });
    await expect(history).toHaveCount(1);
    await expect(history).not.toContainText('@');
    await expect(ana.getByText('Played', { exact: true }).locator('..')).toContainText('1');
    await expect(ana.getByText('Wins', { exact: true }).locator('..')).toContainText('1');
    await expectAccessible(ana);

    // Delete: wrong password first, then the right one.
    await ana.getByRole('button', { name: 'Delete my account' }).click();
    const dialog = ana.getByRole('dialog');
    await dialog.getByLabel('Password', { exact: true }).fill('not-my-password');
    await dialog.getByRole('button', { name: 'Delete forever' }).click();
    await expect(dialog.getByText("That password didn't match")).toBeVisible();
    await dialog.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await dialog.getByRole('button', { name: 'Delete forever' }).click();
    await expect(ana.getByText('Your account is gone. You can still play as a guest.')).toBeVisible({ timeout: 15_000 });
  });
});
