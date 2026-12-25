import { expect, test, uniqueName } from './fixtures';

// No authorize request to resume (bookmarked login page, or the auth server restarted and
// lost the session): logging in must still land in the app, not on the auth server's root.
test('logging in from the login page opened directly lands in the app', async ({ page, context }) => {
  const username = uniqueName('direct');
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

  await context.clearCookies({ name: 'JSESSIONID' });
  await page.goto('http://localhost:8090/auth/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page.getByRole('navigation', { name: 'main-navigation' })).toBeVisible();
});
