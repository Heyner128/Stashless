import { expect, test } from '@playwright/test';

test('an item at or under its reorder point shows as low, at 0 as out', async ({ page }) => {
  // The demo opens on a first visit. Its Shop has shirts under their reorder point (10) and no notebooks.
  await page.goto('/');
  await page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Inventories' }).click();
  await page.getByRole('cell', { name: 'Shop' }).click();
  const shirt = page.locator('app-item-form').filter({ hasText: 'TSHIRT-M-BLACK' });
  await expect(shirt.locator('.item__state')).toHaveText('Low');
  await expect(page.locator('app-item-form').filter({ hasText: 'NOTEBOOK-A5' }).locator('.item__state')).toHaveText('Out');

  // Lower the shirt's reorder point under its 6 on hand: it is no longer low, also after saving.
  await page.waitForLoadState('networkidle');
  await shirt.getByRole('button', { name: /TSHIRT-M-BLACK/ }).click();
  await shirt.getByLabel('Reorder point').fill('5');
  await expect(shirt.locator('.item__state')).toHaveCount(0);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page).toHaveURL(/\/inventories$/);

  await page.getByRole('cell', { name: 'Shop' }).click();
  await expect(page.locator('app-item-form').filter({ hasText: 'TSHIRT-M-BLACK' })).toBeVisible();
  await expect(page.locator('app-item-form').filter({ hasText: 'TSHIRT-M-BLACK' }).locator('.item__state')).toHaveCount(0);
});
