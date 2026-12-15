import { expect, test } from '@playwright/test';

test("an inventory's history records every quantity change", async ({ page }) => {
  // The demo opens on a first visit, with sample stock and a few weeks of history.
  await page.goto('/');
  await page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Inventories' }).click();
  await page.getByRole('cell', { name: 'Warehouse' }).click();

  await page.getByRole('link', { name: 'History', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'History · Warehouse' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Received' }).first()).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Adjusted' }).first()).toBeVisible();

  // Change the first item's quantity: the history shows it first, with the new quantity.
  await page.getByRole('link', { name: 'back to the inventory' }).click();
  // The items' products and options load after the fields appear and move the layout.
  await page.waitForLoadState('networkidle');
  const quantity = page.getByLabel('Quantity').first();
  await expect(quantity).not.toHaveValue('');
  const before = Number(await quantity.inputValue());
  await quantity.fill(String(before + 5));
  await page.getByRole('button', { name: 'Update' }).click();
  await expect(page).toHaveURL(/\/inventories$/);

  await page.getByRole('cell', { name: 'Warehouse' }).click();
  await page.getByRole('link', { name: 'History', exact: true }).click();
  const newest = page.locator('tr.history__row').first();
  await expect(newest).toContainText('+5');
  await expect(newest).toContainText(String(before + 5));
  await expect(newest).toContainText('Adjusted');
});
