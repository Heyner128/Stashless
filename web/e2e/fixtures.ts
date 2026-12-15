import { test as base } from '@playwright/test';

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
