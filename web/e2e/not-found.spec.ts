import { expect, test } from './fixtures';

test('unknown pages and deleted records show "Page not found", with a way back', async ({ page, context }) => {
  await context.clearCookies(); // the demo opens on a first visit
  await page.goto('/');
  await page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Inventories' }).click();

  await page.goto('/no/such/page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();

  await page.goto('/inventories/00000000-0000-0000-0000-000000000000');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Go to Home' }).click();
  await expect(page).toHaveURL(/\/$/);
});
