import { type Page } from '@playwright/test';
import { expect, test } from './test';
import { checkEndScreen } from './endScreen';
import { LOCALES, pathOf, registry, SITE } from './registry';

const sudoku = registry.find((entry) => entry.id === 'game-sudoku')!;
const normalUrl = pathOf(sudoku, 'en');
const dailyUrl = `${normalUrl}?daily=1`;

/** Everything the grid shows, as one text. Two equal texts are the same game. */
async function gridText(page: Page): Promise<string> {
  await expect(page.locator('[data-daily]')).toBeVisible();
  const labels = await page
    .getByRole('gridcell')
    .evaluateAll((cells) => cells.map((cell) => cell.getAttribute('aria-label')));
  return labels.join('|');
}

const hint = (page: Page) => page.getByRole('button', { name: 'Hint' }).click();
const stored = (page: Page, key: string) =>
  page.evaluate((name) => localStorage.getItem(`mindorio:${name}`), key);

test('two visitors get the same daily game, and New game deals it again', async ({ browser }) => {
  const first = await (await browser.newContext()).newPage();
  const second = await (await browser.newContext()).newPage();
  await first.goto(dailyUrl);
  await second.goto(dailyUrl);
  const start = await gridText(first);
  expect(await gridText(second)).toBe(start);
  await hint(first);
  expect(await gridText(first)).not.toBe(start);
  await first.getByRole('button', { name: 'New game' }).click();
  expect(await gridText(first)).toBe(start);
});

test('another day has another game, and yesterday is not continued', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-03-01T12:00:00Z'));
  await page.goto(dailyUrl);
  const monday = await gridText(page);
  await hint(page);
  await page.clock.setFixedTime(new Date('2027-03-02T12:00:00Z'));
  await page.reload();
  expect(await gridText(page)).not.toBe(monday);
  await expect(page.locator('[data-stat="moves"]')).toHaveText('0');
});

test('the daily game and the normal game are saved separately', async ({ page }) => {
  await page.goto(normalUrl);
  await expect(page.locator('[data-daily]')).toHaveCount(0);
  await hint(page);
  await page.goto(dailyUrl);
  await expect(page.locator('[data-stat="moves"]')).toHaveText('0');
  await hint(page);
  await hint(page);
  await page.goto(normalUrl);
  await expect(page.locator('[data-stat="moves"]')).toHaveText('1');
  await page.goto(dailyUrl);
  await expect(page.locator('[data-stat="moves"]')).toHaveText('2');
});

test('the result of a daily game holds the date', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-03-01T12:00:00Z'));
  await page.goto(dailyUrl);
  const won = page.locator('[data-game-result="won"]');
  while (!(await won.isVisible())) await hint(page);
  const result = JSON.parse((await stored(page, 'result:game-sudoku:daily')) ?? '{}');
  expect(result.daily).toBe('2027-03-01');
  await checkEndScreen(page, 'en', ['game-klondike', 'game-lines']);
  expect(await stored(page, 'result:game-sudoku')).toBeNull();
});

test('the canonical URL has no "?daily=1"', async ({ page }) => {
  await page.goto(dailyUrl);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    `${SITE}${normalUrl}`,
  );
});

test('375x667: the Daily label does not push the board off the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  for (const locale of LOCALES) {
    await page.goto(`${pathOf(sudoku, locale)}?daily=1`);
    await expect(page.locator('[data-daily]')).toBeVisible();
    const grid = (await page.getByRole('grid').boundingBox())!;
    expect(grid.y + grid.height).toBeLessThanOrEqual(667);
  }
});
