import { expect, test } from '@playwright/test';

test.use({ colorScheme: 'dark' });

test('follows a dark colour scheme', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Login to Stashless' })).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(20, 20, 23)');
});
