import { expect, test } from './fixtures';

// No authorize request to resume (bookmarked login page, or the auth server restarted and
// lost the session): logging in must still land in the app, not on the auth server's root.
test('logging in from the login page opened directly lands in the app', async ({ page, context }) => {
  const username = `direct${Date.now()}`;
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

  await context.clearCookies({ name: 'JSESSIONID' });
  await page.goto('http://localhost:8090/auth/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page.getByRole('navigation', { name: 'main-navigation' })).toBeVisible();
});
