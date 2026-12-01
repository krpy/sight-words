// Stránka přehledu (stats.html): přihlášení a chybové stavy, odpovědi serveru jsou podvržené.
const { test, expect } = require('@playwright/test');

test('přehled: při chybějícím hesle v Cloudflare jde heslo zadat znovu', async ({ page }) => {
  let mode = 'nokey';
  await page.route('**/api/stats*', route => mode === 'nokey'
    ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"nokey"}' })
    : route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"auth"}' }));
  await page.goto('/stats.html');
  await expect(page.locator('#key')).toBeVisible();
  await page.fill('#key', 'heslo');
  await page.click('#login button');
  await expect(page.locator('#err')).toContainText('STATS_KEY');
  await page.reload();                                   // heslo zůstalo uložené, políčko musí být pořád vidět
  await expect(page.locator('#err')).toContainText('STATS_KEY');
  await expect(page.locator('#key')).toBeVisible();
  mode = 'auth';
  await page.fill('#key', 'spatne');
  await page.click('#login button');
  await expect(page.locator('#loginErr')).toHaveText('Špatné heslo.');
});
