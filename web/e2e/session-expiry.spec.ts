import { expect, type Page, signUpAndLogIn, test } from './fixtures';

const productsLink = (page: Page) =>
  page.getByRole('navigation', { name: 'main-navigation' }).getByRole('link', { name: 'Products' });

// Moving between pages doesn't rerun the login guard, so an API call is the first to notice.
test('an expired access token sends the user to log in again, then back to the page', async ({ page }) => {
  await signUpAndLogIn(page, 'expiry');
  await page.evaluate(() => sessionStorage.setItem('expires_at', '1'));
  await productsLink(page).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('link', { name: 'New product' })).toBeVisible();
});

test('a token the API rejects sends the user to log in again, then back to the page', async ({ page, context }) => {
  const { username, password } = await signUpAndLogIn(page, 'expiry');
  await page.evaluate(() => sessionStorage.setItem('access_token', 'not-a-jwt'));
  await context.clearCookies({ name: 'JSESSIONID' }); // the auth server's session is gone too: the login page must show
  await productsLink(page).click();
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('link', { name: 'New product' })).toBeVisible();
});
