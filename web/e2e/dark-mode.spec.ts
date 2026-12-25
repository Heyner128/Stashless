import { expect, test, uniqueName } from './fixtures';

test.use({ colorScheme: 'dark' });

test('follows a dark colour scheme', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(26, 26, 26)');
});

test.describe('theme chosen in the user menu', () => {
  test.use({ colorScheme: 'light' });

  test('overrides the browser and is remembered', async ({ page }) => {
    const username = uniqueName('theme');
    const password = 'Secret@pass1';
    await page.goto('/');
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
    await expect(page).toHaveURL('/');

    const body = page.locator('body');
    await expect(body).toHaveCSS('background-color', 'rgb(241, 241, 241)');
    await page.getByRole('button', { name: 'User menu' }).click();
    await page.getByRole('radio', { name: 'Dark' }).click();
    await expect(body).toHaveCSS('background-color', 'rgb(26, 26, 26)');

    await page.reload();
    await expect(body).toHaveCSS('background-color', 'rgb(26, 26, 26)');
  });
});
