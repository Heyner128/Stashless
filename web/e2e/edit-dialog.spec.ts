import { expect, test } from '@playwright/test';
import { DEMO } from './demo';

test('editing opens over the list in a dialog that keeps its own URL', async ({ page }) => {
  // The demo opens on a first visit, with sample inventories.
  await page.goto('/');
  await page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Inventories' }).click();
  await page.locator('.inventories__table').getByRole('cell', { name: DEMO.warehouse }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: DEMO.warehouse, level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/\/inventories\/[0-9a-f-]+$/);
  // The list stays underneath (hidden from screen readers while the dialog is open).
  await expect(page.locator('.inventories__table').getByText(DEMO.shop)).toBeAttached();

  // A reload opens the same dialog; closing it goes back to the list.
  await page.reload();
  await expect(dialog.getByRole('heading', { name: DEMO.warehouse, level: 1 })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/inventories$/);

  await page.locator('.inventories__table').getByRole('cell', { name: DEMO.warehouse }).click();
  await dialog.getByRole('link', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/inventories$/);
});

test('creating opens over the list in the same dialog', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Inventories' }).click();
  await page.getByRole('link', { name: 'New inventory' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'New inventory' })).toBeVisible();
  await expect(page).toHaveURL(/\/inventories\/create$/);
  await expect(page.locator('.inventories__table').getByText(DEMO.shop)).toBeAttached();
  await dialog.getByRole('link', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/inventories$/);
});
