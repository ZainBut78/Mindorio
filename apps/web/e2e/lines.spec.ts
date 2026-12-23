import { type Page } from '@playwright/test';
import { expect, test } from './test';
import { checkEndScreen } from './endScreen';
import { LOCALES, pathOf, registry, type Locale } from './registry';

const lines = registry.find((e) => e.id === 'game-lines')!;
const pageUrl = (locale: Locale): string => pathOf(lines, locale);

/** Colour of cell n in a test board: (2 × row + column) mod 7. Neighbours never match, so no line forms. */
const pattern = (cell: number): number => (2 * Math.floor(cell / 9) + (cell % 9)) % 7;

/** Puts a saved Lines game in localStorage before the page loads (same format as core/storage). */
async function seedGame(page: Page, board: (number | null)[], next: number[]): Promise<void> {
  const state = { seed: 'e2e', turn: 0, board, next, score: 0 };
  const save = {
    v: 1,
    seed: 'e2e',
    cfg: JSON.stringify({ mode: 'classic' }),
    state: JSON.stringify(state),
    moves: 0,
    elapsedMs: 0,
    status: 'idle',
  };
  await page.addInitScript((value) => {
    localStorage.setItem('mindorio:game:game-lines', value);
  }, JSON.stringify(save));
}

const emptyBoard = (): (number | null)[] => Array.from({ length: 81 }, () => null);

/** Ball on cell 0 and nothing else: room to move. */
async function oneBall(page: Page): Promise<void> {
  const board = emptyBoard();
  board[0] = 3;
  await seedGame(page, board, [0, 1, 2]);
}

test.describe('Color Lines screen', () => {
  for (const locale of LOCALES) {
    test(`${locale}: 9×9 grid, 5 balls, no console errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await page.goto(pageUrl(locale));
      await expect(page.getByRole('gridcell')).toHaveCount(81);
      await expect(page.locator('[role="gridcell"] > span')).toHaveCount(5);
      expect(errors).toEqual([]);
    });
  }

  test('mouse: pick a ball, then an empty cell moves it and 3 new balls appear', async ({
    page,
  }) => {
    await oneBall(page);
    await page.goto(pageUrl('en'));
    await page.getByRole('gridcell', { name: 'Row 1, column 1' }).click();
    await expect(page.getByRole('gridcell', { name: 'Row 1, column 1' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.getByRole('gridcell', { name: 'Row 1, column 2: empty' }).click();
    await expect(page.locator('[data-stat="moves"]')).toHaveText('1');
    await expect(page.getByRole('gridcell', { name: 'Row 1, column 2: Green' })).toBeVisible();
    await expect(page.locator('[role="gridcell"] > span')).toHaveCount(4);
  });

  test('keyboard: arrow keys move the cursor, Enter picks and moves', async ({ page }) => {
    await oneBall(page);
    await page.goto(pageUrl('en'));
    await page.getByRole('grid').focus();
    await page.keyboard.press('Enter'); // cursor is on cell 0, the ball: select it
    await page.keyboard.press('ArrowRight'); // cursor to cell 1
    await page.keyboard.press('Enter'); // move the selected ball there
    await expect(page.locator('[data-stat="moves"]')).toHaveText('1');
  });

  test('game over: a full board shows the end screen and clears the save', async ({ page }) => {
    const board: (number | null)[] = Array.from({ length: 81 }, (_, cell) => pattern(cell));
    board[80] = null; // the only empty cell
    await seedGame(page, board, [0, 0, 0]);
    await page.goto(pageUrl('en'));
    await page.getByRole('gridcell', { name: 'Row 9, column 8: Blue' }).click(); // cell 79
    await page.getByRole('gridcell', { name: 'Row 9, column 9: empty' }).click();
    const end = page.locator('[data-game-result="lost"]');
    await expect(end).toBeVisible();
    await expect(end).toContainText('Board full. Game over.');
    await checkEndScreen(page, 'en', ['game-klondike', 'game-sudoku']);
    const saved = await page.evaluate(() => localStorage.getItem('mindorio:game:game-lines'));
    expect(saved).toBeNull();
  });

  test('375px: the whole board fits the screen width without horizontal scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(pageUrl('en'));
    const grid = page.getByRole('grid');
    await expect(grid).toBeVisible();
    const box = await grid.boundingBox();
    expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(375);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('Color Lines first screen and messages', () => {
  for (const [width, height] of [
    [375, 667],
    [1280, 800],
  ] as const) {
    test(`${width}x${height}: the whole board is on the first screen`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(pageUrl('en'));
      const box = await page.getByRole('grid').boundingBox();
      expect(box).not.toBeNull();
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(height);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    });
  }

  test('an unreachable target shows a short message in a live region', async ({ page }) => {
    // The ball on cell 0 is walled in by balls on cells 1 and 9.
    const board = emptyBoard();
    board[0] = 3;
    board[1] = 4;
    board[9] = 5;
    await seedGame(page, board, [0, 1, 2]);
    await page.goto(pageUrl('en'));
    await page.getByRole('gridcell', { name: /Row 1, column 1:/ }).click();
    await page.getByRole('gridcell', { name: 'Row 5, column 5: empty' }).click();
    const message = page.getByText('That ball cannot reach that square.');
    await expect(message).toBeVisible();
    await expect(message).toHaveAttribute('aria-live', 'polite');
  });
});
