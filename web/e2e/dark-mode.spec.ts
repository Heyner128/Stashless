import { expect, test } from '@playwright/test';

test.use({ colorScheme: 'dark' });

test('follows a dark colour scheme', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Login to Stashless' })).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(20, 20, 23)');
});

test.describe('theme chosen in the user menu', () => {
  test.use({ colorScheme: 'light' });

  test('overrides the browser and is remembered', async ({ page }) => {
    const username = `theme${Date.now()}`;
    const password = 'Secret@pass1';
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
    await expect(page).toHaveURL('/');

    const body = page.locator('body');
    await expect(body).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await page.getByRole('button', { name: 'User menu' }).click();
    await page.getByRole('menuitem', { name: 'Theme' }).click();
    await page.getByRole('menuitemradio', { name: 'Dark' }).click();
    await expect(body).toHaveCSS('background-color', 'rgb(20, 20, 23)');

    await page.reload();
    await expect(body).toHaveCSS('background-color', 'rgb(20, 20, 23)');
  });
});
