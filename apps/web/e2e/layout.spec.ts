import { type Locator } from '@playwright/test';
import { expect, test } from './test';
import { allRoutes, LOCALES, pathOf, registry } from './registry';

const BOARD_GAMES = ['game-lines', 'game-sudoku', 'game-sudoku-killer'];
const entryOf = (id: string) => registry.find((entry) => entry.id === id)!;

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('element is not visible');
  return { ...box, bottom: box.y + box.height, right: box.x + box.width };
}

for (const id of BOARD_GAMES) {
  test(`${id}, 375x667: big cells on the first screen, controls below the board`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(pathOf(entryOf(id), 'en'));
    const grid = await boxOf(page.getByRole('grid'));
    expect(grid.bottom).toBeLessThanOrEqual(667);
    expect(grid.right).toBeLessThanOrEqual(375);

    const cell = await boxOf(page.getByRole('gridcell').first());
    expect(cell.width).toBeGreaterThanOrEqual(32);
    expect(cell.height).toBeGreaterThanOrEqual(32);

    const board = await boxOf(page.locator('[data-game-board]'));
    for (const name of ['New game', 'Undo', 'Hint', 'Pause']) {
      const button = page.getByRole('button', { name, exact: true });
      const box = await boxOf(button);
      expect(box.y).toBeGreaterThanOrEqual(board.bottom);
      expect([box.width, box.height]).toEqual([44, 44]);
      const icon = await boxOf(button.locator('svg'));
      expect([icon.width, icon.height]).toEqual([20, 20]);
    }
    const picker = await boxOf(page.getByRole('radiogroup'));
    expect(picker.y).toBeGreaterThanOrEqual(board.bottom);
  });

  for (const locale of LOCALES) {
    test(`${id} ${locale}, 1280x800: the colour picker is on the same line as the buttons`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(pathOf(entryOf(id), locale));
      const picker = await boxOf(page.getByRole('radiogroup'));
      const toolbar = page.locator('section').filter({ has: page.getByRole('radiogroup') });
      const firstButton = await boxOf(toolbar.getByRole('button').first());
      expect(picker.y).toBe(firstButton.y);
      expect((await boxOf(page.getByRole('grid'))).bottom).toBeLessThanOrEqual(800);
    });
  }
}

test('375px: no page scrolls sideways, with normal and with large text', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 375, height: 667 });
  const tooWide = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
  for (const { entry, locale } of allRoutes) {
    const url = pathOf(entry, locale);
    await page.goto(url);
    expect(await tooWide(), url).toBe(false);
    await page.evaluate(() => document.documentElement.setAttribute('data-large-text', 'true'));
    expect(await tooWide(), `${url} large text`).toBe(false);
  }
});
