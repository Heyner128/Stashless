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

/** A username no other test, worker or earlier run has taken. */
export function uniqueName(prefix: string) {
  return `${prefix}${Date.now()}${test.info().workerIndex}`;
}

/** Signs up a new user from the login page and logs in, landing in the app. */
export async function signUpAndLogIn(page: Page, prefix = 'e2e') {
  const username = uniqueName(prefix);
  const password = 'Secret@pass1';
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await fillAll([
    [page.getByLabel('Email'), `${username}@example.com`],
    [page.getByLabel('Username'), username],
    [page.getByLabel('Password', { exact: true }), password],
    [page.getByLabel('Confirm password'), password],
  ]);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await fillAll([
    [page.getByLabel('Username'), username],
    [page.getByLabel('Password'), password],
  ]);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('button', { name: 'User menu' })).toBeVisible();
  return { username, password };
}

/** Fills the fields, then checks none lost its value (that once happened under load), so it fails here with a trace. */
async function fillAll(fields: [Locator, string][]) {
  for (const [field, value] of fields) await field.fill(value);
  for (const [field, value] of fields) await expect(field).toHaveValue(value);
}
