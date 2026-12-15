import { expect, test } from '@playwright/test';

test('sign up, log in through OIDC and create a product', async ({ page }) => {
  const username = `e2e${Date.now()}`;
  const password = 'Secret@pass1';

  // The SPA's login guard sends us to the auth server's login page.
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Login to Stashless' })).toBeVisible();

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

  // Back in the SPA with a token.
  await expect(page).toHaveURL('/');
  await page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Products' }).click();
  await page.getByRole('link', { name: 'New Product' }).click();

  const product = `Shirt ${username}`;
  await page.locator('#name').first().fill(product);
  await page.getByLabel('Brand').fill('Acme');
  await page.getByLabel('Description').fill('Plain cotton shirt');
  await page.getByTitle('option name').fill('Size');
  await page.getByTitle('option name').press('Enter');
  await page.getByPlaceholder('size values').fill('M');
  await page.getByPlaceholder('size values').press('Enter');
  await page.getByRole('button', { name: 'Create' }).click();

  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('cell', { name: product })).toBeVisible();
});
