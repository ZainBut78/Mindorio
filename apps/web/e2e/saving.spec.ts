import { type Page } from '@playwright/test';
import { expect, test } from './test';
import { pathOf, registry } from './registry';

const sudoku = registry.find((entry) => entry.id === 'game-sudoku')!;
const SAVE = 'mindorio:game:game-sudoku';

/** Counts how often the game is written to localStorage. */
async function countSaves(page: Page): Promise<void> {
  await page.addInitScript((key) => {
    const counter = window as unknown as { saves: number };
    counter.saves = 0;
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name: string, value: string) {
      if (name === key) counter.saves += 1;
      setItem.call(this, name, value);
    };
  }, SAVE);
}

const saves = (page: Page) => page.evaluate(() => (window as unknown as { saves: number }).saves);
const hint = (page: Page) => page.getByRole('button', { name: 'Hint' }).click();

test('a game is saved once per move, not by the clock, and the save is small', async ({ page }) => {
  await countSaves(page);
  await page.goto(pathOf(sudoku, 'en'));
  await hint(page);
  await hint(page);
  expect(await saves(page)).toBe(2);
  await expect(page.locator('[data-stat="time"]')).toHaveText('0:01');
  expect(await saves(page)).toBe(2);

  const saved = (await page.evaluate((key) => localStorage.getItem(key), SAVE)) ?? '';
  expect(saved.length).toBeGreaterThan(0);
  expect(saved.length).toBeLessThan(2500);
  expect(saved).not.toContain('puzzles');
});

test('closing the tab saves the clock', async ({ page }) => {
  await page.goto(pathOf(sudoku, 'en'));
  await hint(page);
  await expect(page.locator('[data-stat="time"]')).toHaveText('0:02');
  await page.reload();
  await expect(page.locator('[data-stat="moves"]')).toHaveText('1');
  await expect(page.locator('[data-stat="time"]')).toHaveText('0:02');
});
