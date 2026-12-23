import { type Page } from '@playwright/test';
import { expect, test } from './test';
import { LOCALES, pathOf, registry, type Locale } from './registry';

const classic = registry.find((entry) => entry.id === 'game-sudoku')!;
const killer = registry.find((entry) => entry.id === 'game-sudoku-killer')!;
const open = (page: Page, locale: Locale = 'en') => page.goto(pathOf(killer, locale));

const CAGE_COLOUR = 'rgb(243, 207, 166)';
const cageSumOf = (label: string | null) => /cage sum (\d+)$/.exec(label ?? '')?.[1];

for (const locale of LOCALES) {
  test(`${locale}: killer page shows cages and has no console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await open(page, locale);
    await expect(page.getByRole('gridcell')).toHaveCount(81);
    // Cages of 2 to 4 cells: at least 21 are needed to cover the grid.
    expect(await page.locator('[data-cage-sum]').count()).toBeGreaterThanOrEqual(21);
    expect(errors).toEqual([]);
  });
}

test('screen readers hear the cage sum on every cell, and it matches the visible sum', async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole('gridcell', { name: /, cage sum \d+$/ })).toHaveCount(81);
  const pairs = await page.locator('[data-cage-sum]').evaluateAll((sums) =>
    sums.map((sum) => ({
      visible: sum.textContent,
      label: sum.closest('[role="gridcell"]')?.getAttribute('aria-label') ?? '',
    })),
  );
  for (const { visible, label } of pairs) expect(cageSumOf(label)).toBe(visible);
});

test('selecting an empty cell highlights the other cells of its cage', async ({ page }) => {
  await open(page);
  const cell = page.getByRole('gridcell', { name: /: empty, cage sum/ }).first();
  const sum = cageSumOf(await cell.getAttribute('aria-label'));
  await cell.click();
  const highlighted = await page
    .getByRole('gridcell')
    .evaluateAll(
      (cells, colour) =>
        cells
          .filter((el) => getComputedStyle(el).backgroundColor === colour)
          .map((el) => el.getAttribute('aria-label')),
      CAGE_COLOUR,
    );
  expect(highlighted.length).toBeGreaterThanOrEqual(1);
  expect(highlighted.length).toBeLessThanOrEqual(3);
  for (const label of highlighted) expect(cageSumOf(label)).toBe(sum);
});

test('375px: nine notes in one cell do not cover the cage sum', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await open(page);
  const cell = page
    .getByRole('gridcell', { name: /: empty,/ })
    .filter({ has: page.locator('[data-cage-sum]') })
    .first();
  await cell.click();
  await page.getByRole('grid').press('n');
  for (let digit = 1; digit <= 9; digit += 1) await page.getByRole('grid').press(String(digit));
  // The list order can change, so find the cell again by its notes.
  const noted = page.locator('[role="gridcell"][aria-selected="true"]');
  await expect(noted.locator('[data-notes]')).toHaveText('123456789');
  const sum = (await noted.locator('[data-cage-sum]').boundingBox())!;
  const cellBox = (await noted.boundingBox())!;
  for (const note of await noted.locator('[data-notes] > span').all()) {
    const box = (await note.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(sum.y + sum.height);
    expect(box.y + box.height).toBeLessThanOrEqual(cellBox.y + cellBox.height);
  }
});

test('classic and killer pages link to each other in every language', async ({ page }) => {
  for (const locale of LOCALES) {
    for (const [from, to] of [
      [classic, killer],
      [killer, classic],
    ] as const) {
      await page.goto(pathOf(from, locale));
      await expect(page.locator(`main a[href="${pathOf(to, locale)}"]`).first()).toBeVisible();
    }
  }
});

test("Today's challenges opens today's Killer Sudoku", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/en/');
  await expect(page.getByRole('link', { name: /Killer Sudoku · Medium/ })).toHaveAttribute(
    'href',
    `${pathOf(killer, 'en')}?daily=1`,
  );
});

test('the Killer card on the home page opens the killer page', async ({ page }) => {
  await page.goto('/en/');
  await expect(
    page.getByRole('link', { name: 'Killer Sudoku Medium · cages with sums' }),
  ).toHaveAttribute('href', pathOf(killer, 'en'));
});
