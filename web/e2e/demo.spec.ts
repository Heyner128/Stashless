import { expect, test } from '@playwright/test';

test('a first visit opens a demo account that the visitor keeps', async ({ page }) => {
  await page.goto('/');

  // Straight into the app, with sample data and the warning.
  const banner = page.getByRole('status').filter({ hasText: 'demo account' });
  await expect(banner).toContainText('will be deleted on');
  await page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Products' }).click();
  await expect(page.getByText('Classic T-shirt')).toBeVisible();

  await page.goto('/user');
  await expect(page.locator('.profile__value')).toHaveText(/^demo-/);
  const username = await page.locator('.profile__value').textContent();
  await expect(page.getByLabel('Email')).toHaveCount(0);

  // Logging out shows the login page, which offers the demo again: the same account.
  await page.getByRole('button', { name: 'User menu' }).click();
  await page.getByRole('menuitem', { name: 'Logout' }).click();
  await expect(page.getByRole('heading', { name: 'Login to Stashless' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'sign up' })).toBeVisible();
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await expect(banner).toBeVisible();
  await page.goto('/user');
  await expect(page.locator('.profile__value')).toHaveText(username!);
});
