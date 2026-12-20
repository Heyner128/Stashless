import { expect, test } from '@playwright/test';

test('forms show errors under fields, ask before losing changes or deleting, and say what happened', async ({ page }) => {
  // The demo opens on a first visit, with sample inventories.
  await page.goto('/');
  await page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Inventories' }).click();
  const dialog = page.getByRole('dialog').filter({ has: page.locator('app-dialog-layout') });
  const confirm = page.getByRole('alertdialog');

  // Errors under the fields, and nothing is created.
  await page.getByRole('link', { name: 'New inventory' }).click();
  await dialog.getByRole('button', { name: 'Create' }).click();
  await expect(dialog.locator('.field:has(#name) .field-error')).toHaveText('Required');
  await expect(page).toHaveURL(/\/inventories\/create$/);

  // Unsaved changes: Escape asks; Cancel keeps the form, Discard closes it.
  await dialog.getByLabel('Name').first().fill('Back room');
  await page.keyboard.press('Escape');
  await expect(confirm.getByRole('heading', { name: 'Discard changes?' })).toBeVisible();
  await confirm.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog.getByLabel('Name').first()).toHaveValue('Back room');
  // Escape while the confirm is still closing reaches the closing one, whose buttons never take clicks.
  await expect(confirm).toBeHidden();
  await page.keyboard.press('Escape');
  await confirm.getByRole('button', { name: 'Discard' }).click();
  await expect(page).toHaveURL(/\/inventories$/);

  // Creating and saving say so. (No items: the demo's inventories share SKUs, which can't be deleted.)
  await page.getByRole('link', { name: 'New inventory' }).click();
  await dialog.getByLabel('Name').first().fill('Back room');
  await dialog.getByRole('button', { name: 'Remove item' }).click();
  await dialog.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByText('Created Back room')).toBeVisible();
  await page.getByRole('cell', { name: 'Back room' }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved Back room')).toBeVisible();

  // Delete asks first; Cancel changes nothing.
  await page.getByRole('cell', { name: 'Back room' }).click();
  await dialog.getByRole('button', { name: 'Edit details' }).click();
  await dialog.getByRole('button', { name: 'Delete inventory' }).click();
  await expect(confirm.getByRole('heading', { name: 'Delete Back room?' })).toBeVisible();
  await confirm.getByRole('button', { name: 'Cancel' }).click();
  await expect(confirm).toBeHidden();
  await dialog.getByRole('button', { name: 'Delete inventory' }).click();
  await confirm.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Deleted Back room')).toBeVisible();
  await expect(page).toHaveURL(/\/inventories$/);
  await expect(page.getByRole('cell', { name: 'Back room' })).toHaveCount(0);
});
