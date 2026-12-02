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

  test('forgot password: reset email, set a new password, log in with it (#1)', async ({ browser }) => {
    const email = `reset-${Date.now()}@example.com`;
    const NEW_PASSWORD = 'new-flags-are-fun-7';
    const ana = await newPlayer(browser);

    // A confirmed account.
    await ana.goto('/account');
    await ana.getByRole('tab', { name: 'Make an account' }).click();
    await ana.getByLabel('Email').fill(email);
    await ana.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await ana.getByLabel('Your name').fill('Ana');
    await ana.getByLabel("I'm 13 or older").check();
    await ana.getByRole('button', { name: 'Create account' }).click();
    await expect(ana.getByText('Check your email to save your battles')).toBeVisible({ timeout: 15_000 });
    await ana.goto(await emailLink(email, 'verify'));
    await expect(ana.getByText('Your email is confirmed!')).toBeVisible({ timeout: 15_000 });

    // Log out and ask for a reset link.
    await ana.goto('/account');
    await ana.getByRole('button', { name: 'Log out' }).click();
    await ana.getByLabel('Email').fill(email);
    await ana.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(ana.getByText('If that email has an account, we sent a link.')).toBeVisible();

    // The email opens the reset screen; pick a new password.
    await ana.goto(await emailLink(email, 'type=recovery'));
    await expect(ana.getByRole('heading', { name: 'Pick a new password' })).toBeVisible({ timeout: 15_000 });
    await ana.getByLabel('New password').fill(NEW_PASSWORD);
    await expectAccessible(ana);
    await ana.getByRole('button', { name: 'Save new password' }).click();
    await expect(ana.getByText('All set! Your new password works now.')).toBeVisible({ timeout: 15_000 });

    // The old password no longer works; the new one does.
    await ana.goto('/account');
    await ana.getByRole('button', { name: 'Log out' }).click();
    await ana.getByLabel('Email').fill(email);
    await ana.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await ana.getByRole('button', { name: 'Log in' }).last().click();
    await expect(ana.getByText("That email and password didn't match.")).toBeVisible({ timeout: 15_000 });
    await ana.getByLabel('Password', { exact: true }).fill(NEW_PASSWORD);
    await ana.getByRole('button', { name: 'Log in' }).last().click();
    await expect(ana.getByText(email)).toBeVisible({ timeout: 15_000 });
  });

  test('an old or broken reset link asks for a new one', async ({ browser }) => {
    const page = await newPlayer(browser);
    await page.goto('/account/reset#error=access_denied&error_code=otp_expired');
    await expect(page.getByText('That link is too old. Ask for a new one.')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('link', { name: 'Get a new link' })).toHaveAttribute('href', '/account');
  });
});
