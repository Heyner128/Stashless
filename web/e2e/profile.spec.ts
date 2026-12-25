import { expect, signUpAndLogIn, test } from './fixtures';

test('the profile page changes the email, the low-stock email and the password', async ({ page }) => {
  const { username, password } = await signUpAndLogIn(page, 'profile');
  const newPassword = 'Changed@pass2';
  await page.getByRole('button', { name: 'User menu' }).click();
  await page.getByRole('menuitem', { name: 'Profile' }).click();
  await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible();
  await expect(page.locator('app-edit-user').getByText(username)).toBeVisible();
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(`${username}@example.com`);

  await page.getByLabel('Email', { exact: true }).fill(`${username}@changed.example.com`);
  const lowStockEmail = page.getByLabel('Email me when items need reordering');
  await expect(lowStockEmail).toBeChecked();
  await lowStockEmail.uncheck();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Account saved.')).toBeVisible();

  await page.getByLabel('Current password').fill('Wrong@pass9');
  await page.getByLabel('New password', { exact: true }).fill(newPassword);
  await page.getByLabel('Confirm new password').fill(newPassword);
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByText('The current password isn’t correct.')).toBeVisible();

  await page.getByLabel('Current password').fill(password);
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByText('Password changed.')).toBeVisible();

  // The email was kept; logging out ends the session, and the new password logs back in.
  await page.reload();
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(`${username}@changed.example.com`);
  await expect(page.getByLabel('Email me when items need reordering')).not.toBeChecked();
  await page.getByRole('button', { name: 'User menu' }).click();
  await page.getByRole('menuitem', { name: 'Logout' }).click();
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(newPassword);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('button', { name: 'User menu' })).toBeVisible();
});
