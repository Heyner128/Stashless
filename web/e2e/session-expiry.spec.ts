import { expect, Page, test } from './fixtures';

async function signUpAndLogIn(page: Page) {
  const username = `expiry${Date.now()}${test.info().workerIndex}`;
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
  await expect(page.getByRole('navigation', { name: 'main-navigation' })).toBeVisible();
  return { username, password };
}

const productsLink = (page: Page) =>
  page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Products' });

// Moving between pages doesn't rerun the login guard, so an API call is the first to notice.
test('an expired access token sends the user to log in again, then back to the page', async ({ page }) => {
  await signUpAndLogIn(page);
  await page.evaluate(() => sessionStorage.setItem('expires_at', '1'));
  await productsLink(page).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('link', { name: 'New Product' })).toBeVisible();
});

test('a token the API rejects sends the user to log in again, then back to the page', async ({ page, context }) => {
  const { username, password } = await signUpAndLogIn(page);
  await page.evaluate(() => sessionStorage.setItem('access_token', 'not-a-jwt'));
  await context.clearCookies({ name: 'JSESSIONID' }); // the auth server's session is gone too: the login page must show
  await productsLink(page).click();
  await expect(page.getByRole('heading', { name: 'Login to Stashless' })).toBeVisible();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('link', { name: 'New Product' })).toBeVisible();
});
