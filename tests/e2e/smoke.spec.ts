import { expect, test } from '@playwright/test';

test('bootstraps Insight HomeView without runtime errors', async ({ page }) => {
  await page.route('https://telegram.org/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: 'window.Telegram = { WebApp: { initData: "", initDataUnsafe: {}, ready: () => {}, expand: () => {}, MainButton: { show: () => {}, hide: () => {}, setText: () => {}, onClick: () => {}, offClick: () => {} }, BackButton: { show: () => {}, hide: () => {}, onClick: () => {}, offClick: () => {} }, CloudStorage: { getItem: (_k, cb) => cb(null, ""), setItem: (_k, _v, cb) => cb(null, true) }, HapticFeedback: { impactOccurred: () => {}, notificationOccurred: () => {}, selectionChanged: () => {} }, showAlert: () => {} } };',
    });
  });

  const pageErrors: string[] = [];
  page.on('pageerror', (error) => {
    pageErrors.push(error.message);
  });

  await page.goto('./');
  const root = page.locator('#app');
  await expect(root).toHaveAttribute('data-bootstrapped', 'true');
  await expect(page.locator('.home-title')).toHaveText('اینسایت');
  await expect(page.locator('#btn-go-quiz')).toBeVisible();
  expect(pageErrors).toEqual([]);
});
