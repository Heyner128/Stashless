import { expect, test } from '@playwright/test';
import { DEMO } from './demo';

test('an item at or under its reorder point shows as low, at 0 as out', async ({ page }) => {
  // The demo opens on a first visit. Its Shop has a shirt under its reorder point and no notebooks.
  await page.goto('/');
  await page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Inventories' }).click();
  await page.getByRole('cell', { name: DEMO.shop }).click();
  const shirt = page.locator('app-item-form').filter({ hasText: DEMO.lowInShop });
  await expect(shirt.locator('.item__state')).toHaveText('Low');
  await expect(page.locator('app-item-form').filter({ hasText: DEMO.outInShop }).locator('.item__state')).toHaveText('Out');

  // Lower the shirt's reorder point under its 6 on hand: it is no longer low, also after saving.
  // Wait for the items to replace the loading placeholders before using them.
  await expect(page.locator('.skeleton')).toHaveCount(0);
  await shirt.getByRole('button', { name: new RegExp(DEMO.lowInShop) }).click();
  await shirt.getByLabel('Reorder point').fill('5');
  await expect(shirt.locator('.item__state')).toHaveCount(0);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page).toHaveURL(/\/inventories$/);

  await page.getByRole('cell', { name: DEMO.shop }).click();
  await expect(page.locator('app-item-form').filter({ hasText: DEMO.lowInShop })).toBeVisible();
  await expect(page.locator('app-item-form').filter({ hasText: DEMO.lowInShop }).locator('.item__state')).toHaveCount(0);
});
