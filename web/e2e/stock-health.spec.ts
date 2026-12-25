import { expect, test } from '@playwright/test';
import { DEMO } from './demo';

test('home lists low and out items under their tabs, and a card opens the item', async ({ page }) => {
  // The demo opens on a first visit; its Shop has no notebooks left.
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Stock health' })).toBeVisible();
  const items = page.getByRole('list', { name: 'Items' });
  const notebook = items.getByRole('link').filter({ hasText: DEMO.outInShop }).filter({ hasText: DEMO.shop });
  await expect(notebook).toContainText('Out');
  await expect(items.getByRole('link').filter({ hasText: 'Low' }).first()).toBeVisible();

  await page.getByRole('radio', { name: /Out of stock/ }).click();
  await expect(items.getByRole('link').filter({ hasText: 'Low' })).toHaveCount(0);
  await expect(notebook).toBeVisible();

  await notebook.click();
  const row = page.locator('app-item-form').filter({ hasText: DEMO.outInShop });
  await expect(row).toHaveClass(/item--open/);
  await expect(row.getByLabel('Reorder point')).toBeVisible();
});
