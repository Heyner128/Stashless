import { expect, Page, test } from '@playwright/test';

async function signUpAndLogIn(page: Page, prefix: string) {
  const username = `${prefix}${Date.now()}`;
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
  await expect(page.getByRole('button', { name: 'User menu' })).toBeVisible();
  return username;
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the side menu closes from outside, the user menu is a full-width sheet', async ({ page }) => {
    const username = await signUpAndLogIn(page, 'phone');

    const nav = page.getByRole('navigation', { name: 'main-navigation' });
    await page.getByRole('button', { name: 'menu', exact: true }).click();
    await expect(nav).toBeVisible();
    await page.locator('.mat-drawer-backdrop').click({ position: { x: 360, y: 400 } }); // outside the side menu
    await expect(nav).toBeHidden();

    await page.getByRole('button', { name: 'User menu' }).click();
    const sheet = page.getByRole('dialog', { name: 'User menu' });
    await expect(sheet).toContainText(username);
    expect((await sheet.boundingBox())?.width).toBe(390);
    await expect(sheet.getByRole('radio', { name: 'System' })).toHaveAttribute('aria-checked', 'true');
    await sheet.getByRole('button', { name: 'Close' }).click();
    await expect(sheet).toBeHidden();
  });
});

test('on a desktop the user menu floats and its icons fit', async ({ page }) => {
  await signUpAndLogIn(page, 'desk');
  await page.getByRole('button', { name: 'User menu' }).click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  expect((await menu.boundingBox())!.width).toBeLessThan(400);
  for (const icon of await page.locator('.mat-mdc-menu-item .mat-icon').all()) {
    const { fontSize, width } = await icon.evaluate((e) => {
      const style = getComputedStyle(e);
      return { fontSize: style.fontSize, width: style.width };
    });
    expect(fontSize).toBe(width); // a glyph larger than its box is clipped
  }
});
