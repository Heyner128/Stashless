import { expect, test } from '@playwright/test';

test('the profile page changes the email and the password', async ({ page }) => {
  const username = `profile${Date.now()}`;
  const password = 'Secret@pass1';
  const newPassword = 'Changed@pass2';
  await page.goto('/');
  await page.getByRole('link', { name: 'sign up' }).click();
  await expect(page.getByRole('heading', { name: 'Create an Stashless account' })).toBeVisible();
  await page.getByLabel('Email').fill(`${username}@example.com`);
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Password Confirmation').fill(password);
  await page.getByRole('button', { name: 'Signup' }).click();
  await expect(page.getByRole('heading', { name: 'Login to Stashless' })).toBeVisible();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();

  await page.getByRole('button', { name: 'User menu' }).click();
  await page.getByRole('menuitem', { name: 'Profile' }).click();
  await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible();
  await expect(page.locator('app-edit-user').getByText(username)).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveValue(`${username}@example.com`);

  await page.getByLabel('Email').fill(`${username}@changed.example.com`);
  await page.getByRole('button', { name: 'Save email' }).click();
  await expect(page.getByText('Email saved.')).toBeVisible();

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
  await expect(page.getByLabel('Email')).toHaveValue(`${username}@changed.example.com`);
  await page.getByRole('button', { name: 'User menu' }).click();
  await page.getByRole('menuitem', { name: 'Logout' }).click();
  await expect(page.getByRole('heading', { name: 'Login to Stashless' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Login to Stashless' })).toBeVisible();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(newPassword);
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page.getByRole('button', { name: 'User menu' })).toBeVisible();
});
