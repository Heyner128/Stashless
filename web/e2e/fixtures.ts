import { test as base, expect, type Locator, type Page } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/**
 * A first visit opens the demo account by itself. These tests sign up and log in, so they start as
 * a visitor who has logged out: the login page shows. demo.spec.ts tests the first visit.
 */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addCookies([
      { name: 'stashless_auto_demo', value: 'off', domain: 'localhost', path: '/auth' },
    ]);
    await use(context);
  },
});

/**
 * Signs up a new user from the login page and logs in, landing in the app. Types only once each
 * page has settled, and types again any field that lost its value before submitting: under load,
 * a field filled too early came back empty and the form failed with "Required".
 */
export async function signUpAndLogIn(page: Page, prefix = 'e2e') {
  const username = `${prefix}${Date.now()}${test.info().workerIndex}`;
  const password = 'Secret@pass1';
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await fillAll(page, [
    [page.getByLabel('Email'), `${username}@example.com`],
    [page.getByLabel('Username'), username],
    [page.getByLabel('Password', { exact: true }), password],
    [page.getByLabel('Confirm password'), password],
  ]);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await fillAll(page, [
    [page.getByLabel('Username'), username],
    [page.getByLabel('Password'), password],
  ]);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('button', { name: 'User menu' })).toBeVisible();
  return { username, password };
}

/** Fills the fields, then checks they all kept their values, filling again until they do. */
async function fillAll(page: Page, fields: [Locator, string][]) {
  await page.waitForLoadState('networkidle');
  await expect(async () => {
    for (const [field, value] of fields) {
      if ((await field.inputValue()) !== value) await field.fill(value);
    }
    for (const [field, value] of fields) await expect(field).toHaveValue(value, { timeout: 500 });
  }).toPass();
}
