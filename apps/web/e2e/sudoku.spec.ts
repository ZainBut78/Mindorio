import { type Locator, type Page } from '@playwright/test';
import { expect, test } from './test';
import { pathOf, registry, type Entry } from './registry';

const sudoku = registry.find((e) => e.id === 'game-sudoku') as Entry;
const url = (page: Page) => page.goto(pathOf(sudoku, 'en'));

const cell = (page: Page, row: number, column: number) =>
  page.getByRole('gridcell', { name: new RegExp(`^Row ${row}, column ${column}:`) });

/** Cells that still show nothing (no digit, notes allowed). */
const emptyCells = (page: Page) => page.getByRole('gridcell', { name: /: empty$/ });

/** Row and column of a cell. Every game is random, so tests look for a cell that is really empty. */
async function placeOf(cellLocator: Locator): Promise<{ row: number; column: number }> {
  const name = (await cellLocator.getAttribute('aria-label')) ?? '';
  const [, row, column] = /Row (\d), column (\d)/.exec(name) ?? [];
  return { row: Number(row), column: Number(column) };
}

/** Selects the cell left of an empty one and moves right with the keyboard. Returns the empty cell. */
async function arrowToEmptyCell(page: Page): Promise<Locator> {
  const empty = page.getByRole('gridcell', { name: /column [2-9]: empty$/ }).first();
  const { row, column } = await placeOf(empty);
  await cell(page, row, column - 1).click();
  await page.getByRole('grid').press('ArrowRight');
  return cell(page, row, column);
}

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
    const { row, column } = await placeOf(emptyCells(page).first());
    const target = cell(page, row, column);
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
    const target = await arrowToEmptyCell(page);
    await expect(target).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('7');
    await expect(target).toHaveAttribute('aria-label', /: (7|wrong 7)$/);
    await page.keyboard.press('Escape');
    await expect(target).toHaveAttribute('aria-selected', 'false');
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
    const target = await arrowToEmptyCell(page);
    await page.keyboard.press('3');
    await expect(target).toHaveAttribute('aria-label', /: empty$/);
    await expect(target).toContainText('3');
  });

  test('hint fills exactly one correct cell', async ({ page }) => {
    await url(page);
    const before = await emptyCells(page).count();
    await page.getByRole('button', { name: 'Hint' }).click();
    await expect(emptyCells(page)).toHaveCount(before - 1);
    await expect(page.locator('[data-stat="mistakes"]')).toHaveText('0');
  });

  test('hint fills the selected cell when it is empty', async ({ page }) => {
    await url(page);
    const { row, column } = await placeOf(emptyCells(page).last());
    const target = cell(page, row, column);
    await target.click();
    await page.getByRole('button', { name: 'Hint' }).click();
    await expect(target).toHaveAttribute('aria-label', /: \d$/);
  });

  test('selecting a digit highlights every cell with the same digit', async ({ page }) => {
    await url(page);
    const clue = page.getByRole('gridcell', { name: /: clue \d$/ }).first();
    await clue.click();
    const digit = /clue (\d)$/.exec((await clue.getAttribute('aria-label')) ?? '')?.[1];
    // Same-digit cells are exactly the ones with this background; the selected cell has its own.
    const highlighted = await page
      .getByRole('gridcell')
      .evaluateAll((cells) =>
        cells
          .filter((el) => getComputedStyle(el).backgroundColor === 'rgb(234, 215, 164)')
          .map((el) => el.getAttribute('aria-label')?.slice(-1)),
      );
    const sameDigit = await page.getByRole('gridcell', { name: `clue ${digit}` }).count();
    expect(sameDigit).toBeGreaterThan(1);
    expect(highlighted).toEqual(Array.from({ length: sameDigit - 1 }, () => digit));
  });

  test('desktop: the number pad is to the right of the grid', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await url(page);
    const grid = await page.getByRole('grid').boundingBox();
    const pad = await page.getByRole('group', { name: 'Number pad' }).boundingBox();
    expect(pad?.x ?? 0).toBeGreaterThan((grid?.x ?? 0) + (grid?.width ?? 0));
    expect((pad?.y ?? 0) + (pad?.height ?? 0)).toBeLessThanOrEqual(800);
  });

  test('a digit on the pad is dimmed once all nine are placed', async ({ page }) => {
    await url(page);
    const pad = page.getByRole('group', { name: 'Number pad' });
    await expect(pad.getByRole('button', { disabled: true })).toHaveCount(0);
    const open = await emptyCells(page).count();
    for (let i = 0; i < open - 1; i += 1) await page.getByRole('button', { name: 'Hint' }).click();
    // One open cell is left, so eight digits are complete.
    await expect(pad.getByRole('button', { disabled: true })).toHaveCount(8);
  });

  test('every sudoku page in English renders its grid', async ({ page }) => {
    for (const entry of registry.filter((e) => e.id.startsWith('game-sudoku') && e.locales.en)) {
      await page.goto(pathOf(entry, 'en'));
      await expect(page.getByRole('gridcell')).toHaveCount(81);
    }
  });
});
