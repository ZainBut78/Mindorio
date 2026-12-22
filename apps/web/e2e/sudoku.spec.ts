import { expect, test, type Page } from '@playwright/test';
import { pathOf, registry, type Entry } from './registry';

const sudoku = registry.find((e) => e.id === 'game-sudoku') as Entry;
const url = (page: Page) => page.goto(pathOf(sudoku, 'en'));

const cell = (page: Page, row: number, column: number) =>
  page.getByRole('gridcell', { name: new RegExp(`^Row ${row}, column ${column}:`) });

/** Cells that still show nothing (no digit, notes allowed). */
const emptyCells = (page: Page) => page.getByRole('gridcell', { name: /: empty$/ });

test.describe('Sudoku screen', () => {
  test('en: 81 cells, clues are named, no console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await url(page);
    await expect(page.getByRole('gridcell')).toHaveCount(81);
    await expect(page.getByRole('gridcell', { name: /: clue \d$/ }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  for (const [width, height] of [
    [375, 667],
    [1280, 800],
  ] as const) {
    test(`${width}x${height}: the whole grid is on the first screen`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await url(page);
      const box = await page.getByRole('grid').boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(height);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    });
  }

  test('mouse + pad: a digit lands in the selected cell, and a wrong one counts as a mistake', async ({
    page,
  }) => {
    await url(page);
    // Pin the cell by its row and column: the emptyCells locator changes after each move.
    const name = (await emptyCells(page).first().getAttribute('aria-label')) ?? '';
    const [, row, column] = /Row (\d), column (\d)/.exec(name) ?? [];
    const target = cell(page, Number(row), Number(column));
    await target.click();
    await expect(target).toHaveAttribute('aria-selected', 'true');
    await page
      .getByRole('group', { name: 'Number pad' })
      .getByRole('button', { name: '5' })
      .click();
    const label = await target.getAttribute('aria-label');
    const mistakes = Number(await page.locator('[data-stat="mistakes"]').textContent());
    expect(label).toMatch(/: (5|wrong 5)$/);
    expect(mistakes).toBe(label?.endsWith('wrong 5') ? 1 : 0);
  });

  test('keyboard: arrows select, a digit fills, Escape clears the selection', async ({ page }) => {
    await url(page);
    await page.getByRole('grid').focus();
    await page.keyboard.press('ArrowRight');
    await expect(cell(page, 1, 2)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('7');
    await expect(cell(page, 1, 2)).toHaveAttribute('aria-label', /: (7|wrong 7)$/);
    await page.keyboard.press('Escape');
    await expect(cell(page, 1, 2)).toHaveAttribute('aria-selected', 'false');
  });

  test('notes: N switches the pad to pencil marks, which leave the cell empty', async ({
    page,
  }) => {
    await url(page);
    await page.getByRole('grid').focus();
    await page.keyboard.press('n');
    await expect(page.getByRole('button', { name: 'Notes: on' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('3');
    await expect(cell(page, 1, 2)).toHaveAttribute('aria-label', /: empty$/);
    await expect(cell(page, 1, 2)).toContainText('3');
  });

  test('hint fills exactly one correct cell', async ({ page }) => {
    await url(page);
    const before = await emptyCells(page).count();
    await page.getByRole('button', { name: 'Hint' }).click();
    await expect(emptyCells(page)).toHaveCount(before - 1);
    await expect(page.locator('[data-stat="mistakes"]')).toHaveText('0');
  });

  test('every sudoku page in English renders its grid', async ({ page }) => {
    for (const entry of registry.filter((e) => e.id.startsWith('game-sudoku') && e.locales.en)) {
      await page.goto(pathOf(entry, 'en'));
      await expect(page.getByRole('gridcell')).toHaveCount(81);
    }
  });
});
