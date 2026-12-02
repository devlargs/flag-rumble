import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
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

/** Picks the right answer (or any wrong one) for the flag on screen. */
export async function answer(page: Page, right: boolean): Promise<void> {
  const code = await flagCode(page);
  const sel = right ? `main button[data-country="${code}"]` : `main button[data-country]:not([data-country="${code}"])`;
  await page.locator(sel).first().click();
}

/** Host starts, then both players answer all 10 questions. `hostRight`/`guestRight` decide each pick. */
export async function playBattle(
  host: Page,
  guest: Page,
  hostRight: (i: number) => boolean,
  guestRight: (i: number) => boolean,
  onQuestion?: (code: string) => void,
): Promise<void> {
  for (let i = 1; i <= 10; i++) {
    await expect(host.getByText(`Question ${i} of 10`).first()).toBeVisible({ timeout: 15_000 });
    await expect(guest.getByText(`Question ${i} of 10`).first()).toBeVisible({ timeout: 15_000 });
    onQuestion?.(await flagCode(host));
    await answer(host, hostRight(i));
    await answer(guest, guestRight(i));
    await expect(host.getByText(/^This is /)).toBeVisible({ timeout: 10_000 });
  }
  await expect(host.getByRole('heading', { name: 'Battle done!' })).toBeVisible({ timeout: 15_000 });
}

/** Local function secrets come from supabase/.env.local (never committed). */
function localEnv(name: string): string {
  if (process.env[name]) return process.env[name] as string;
  const file = resolve(__dirname, '../../../supabase/.env.local');
  if (!existsSync(file)) return '';
  const line = readFileSync(file, 'utf8')
    .split('\n')
    .find((l) => l.startsWith(`${name}=`));
  return line ? line.slice(name.length + 1).trim() : '';
}

const SUPABASE_URL = process.env['BATTLE_SUPABASE_URL'] ?? 'http://127.0.0.1:54321';

/** Runs the cron sweep by hand (it runs every minute in production). */
export async function runSweep(): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/battle/sweep`, {
    method: 'POST',
    headers: { 'x-sweep-secret': localEnv('SWEEP_SECRET') },
  });
  expect(res.status).toBe(200);
}

const MAILPIT = process.env['BATTLE_MAILPIT_URL'] ?? 'http://localhost:54324';

/** Newest email link sent to `to` (local Mailpit). */
export async function emailLink(to: string, contains: string): Promise<string> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const list = (await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)).json()) as {
      messages: { ID: string }[];
    };
    const first = list.messages[0];
    if (first) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${first.ID}`)).json()) as { HTML: string; Text: string };
      const link = [...`${msg.HTML} ${msg.Text}`.matchAll(/https?:\/\/[^\s"'<>]+/g)]
        .map((m) => m[0].replace(/&amp;/g, '&'))
        .find((l) => l.includes(contains));
      if (link) return link;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`no email for ${to}`);
}

/** No serious or critical WCAG 2.1 AA problems on the current screen. */
export async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}
