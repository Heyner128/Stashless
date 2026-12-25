import { expect, test, uniqueName } from './fixtures';

test('sign up, log in through OIDC and create a product', async ({ page }) => {
  const username = uniqueName('e2e');
  const password = 'Secret@pass1';

  // The SPA's login guard sends us to the auth server's login page.
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();

  await page.getByRole('link', { name: 'Create an account' }).click();

  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await page.getByLabel('Email').fill(`${username}@example.com`);
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();

  // Back in the SPA with a token.
  await expect(page).toHaveURL('/');
  await page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Products' }).click();
  await page.getByRole('link', { name: 'New product' }).click();

  const product = `Shirt ${username}`;
  await page.locator('#name').first().fill(product);
  await page.getByLabel('Brand').fill('Acme');
  await page.getByLabel('Description').fill('Plain cotton shirt');
  await page.getByLabel('New option name').fill('Size');
  await page.getByLabel('New option name').press('Enter');
  await page.getByPlaceholder('size values').fill('M');
  await page.getByPlaceholder('size values').press('Enter');
  await page.getByRole('button', { name: 'Create' }).click();

  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('cell', { name: product })).toBeVisible();
});
