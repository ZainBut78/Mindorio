import { expect, test as base } from '@playwright/test';

/**
 * The `test` of all browser tests. A game page first shows a fixed table, then the saved or new
 * game takes its place. A test that clicks in between plays on the wrong table, so opening a page
 * here waits until that has happened.
 */
export const test = base.extend({
  page: async ({ page }, runTest) => {
    const gameIsReady = () => expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    const goto = page.goto.bind(page);
    const reload = page.reload.bind(page);
    page.goto = async (...options) => {
      const response = await goto(...options);
      await gameIsReady();
      return response;
    };
    page.reload = async (...options) => {
      const response = await reload(...options);
      await gameIsReady();
      return response;
    };
    await runTest(page);
  },
});

export { expect };
