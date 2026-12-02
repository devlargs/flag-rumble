import { expect, test } from '@playwright/test';
import { next, pickCorrect, startRound } from './support';

// Defense-in-depth headers (issue #7).
test.describe('Security headers', () => {
  for (const path of ['/', '/account']) {
    test(`${path} sends CSP, frame and sniffing protections`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.ok()).toBe(true);
      const h = res.headers();
      const csp = h['content-security-policy'] ?? '';
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("base-uri 'self'");
      expect(csp).toContain("form-action 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(h['x-frame-options']).toBe('DENY');
      expect(h['x-content-type-options']).toBe('nosniff');
      expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(h['permissions-policy']).toBe('camera=(), microphone=(), geolocation=()');
      expect(h['x-powered-by']).toBeUndefined();
    });
  }

  test('service worker and .well-known routes still load', async ({ request }) => {
    const sw = await request.get('/serwist/sw.js');
    expect(sw.ok()).toBe(true);
    expect(sw.headers()['content-type']).toMatch(/javascript/);
    for (const path of ['/.well-known/assetlinks.json', '/.well-known/apple-app-site-association']) {
      const res = await request.get(path);
      expect(res.ok()).toBe(true);
      expect(res.headers()['content-type']).toMatch(/json/);
    }
  });

  test('a solo round logs no CSP violations', async ({ page }) => {
    const violations: string[] = [];
    page.on('console', (msg) => {
      if (/Content Security Policy|Content-Security-Policy/i.test(msg.text())) violations.push(msg.text());
    });
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (e) => {
        console.error(`Content Security Policy violation: ${e.violatedDirective} ${e.blockedURI}`);
      });
    });
    await startRound(page);
    for (let i = 0; i < 10; i++) {
      await pickCorrect(page);
      await next(page);
    }
    await expect(page.getByTestId('final-score')).toBeVisible();
    await page.goto('/account');
    await page.goto('/battle');
    await page.evaluate(() => navigator.serviceWorker.ready);
    expect(violations).toEqual([]);
  });
});
