import { expect, test } from '@playwright/test';
import { DEMO } from './demo';

test('home lists low and out items under their tabs, and a row opens the item', async ({ page }) => {
  // The demo opens on a first visit; its Shop has no notebooks left.
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Stock health' })).toBeVisible();
  const rows = page.getByRole('table', { name: 'Items' }).getByRole('row');
  const notebook = rows.filter({ hasText: DEMO.outInShop }).filter({ hasText: DEMO.shop });
  await expect(notebook).toContainText('Out of stock');
  await expect(rows.filter({ hasText: 'Low' }).first()).toBeVisible();

  await page.getByRole('radio', { name: /Out of stock/ }).click();
  await expect(rows.filter({ hasText: 'Low' })).toHaveCount(0);
  await expect(notebook).toBeVisible();

  await notebook.getByRole('link').click();
  const item = page.locator('app-item-form').filter({ hasText: DEMO.outInShop });
  await expect(item).toHaveClass(/item--open/);
  await expect(item.getByLabel('Reorder point')).toBeVisible();
});
