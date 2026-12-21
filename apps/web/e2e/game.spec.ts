import { expect, test, type Page } from '@playwright/test';
import { LOCALES, pathOf, registry, type Locale } from './registry';

const klondike = registry.find((e) => e.id === 'game-klondike')!;
const home = registry.find((e) => e.id === 'home')!;
const urlOf = (entry: typeof klondike, l: Locale): string => pathOf(entry, l);

const bg = (page: Page, selector: string): Promise<string> =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);

test.describe('game board (Luxury Card Room table)', () => {
  test('default felt is red #7a1420 inside a dark-wood rail with a thin gold line', async ({
    page,
  }) => {
    await page.goto(urlOf(klondike, 'en'));
    const board = page.locator('[data-game-board]');
    await expect(board).toBeVisible();
    expect(await bg(page, '[data-game-board]')).toBe('rgb(42, 22, 12)'); // wood #2a160c
    expect(await bg(page, '[data-felt]')).toBe('rgb(122, 20, 32)'); // felt #7a1420
    const gold = await board
      .locator('> div')
      .first()
      .evaluate((el) => getComputedStyle(el).borderTopColor);
    expect(gold).toBe('rgb(201, 162, 74)'); // #c9a24a
    // casino-table shape: strongly rounded outer rail + inner vignette overlay
    const radius = await board.evaluate((el) =>
      parseFloat(getComputedStyle(el).borderTopLeftRadius),
    );
    expect(radius).toBeGreaterThanOrEqual(32);
    await expect(page.locator('[data-felt] > div[aria-hidden="true"]').first()).toBeAttached();
  });

  test('green and navy are options and are remembered across reloads (no flash)', async ({
    page,
  }) => {
    await page.goto(urlOf(klondike, 'en'));
    await page.getByRole('radio', { name: 'Green' }).click();
    expect(await bg(page, '[data-felt]')).toBe('rgb(29, 90, 62)');
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.dataset['boardTheme'])).toBe('green');
    expect(await bg(page, '[data-felt]')).toBe('rgb(29, 90, 62)');
    await page.getByRole('radio', { name: 'Navy' }).click();
    expect(await bg(page, '[data-felt]')).toBe('rgb(20, 40, 79)');
    await page.getByRole('radio', { name: 'Red' }).click();
    expect(await bg(page, '[data-felt]')).toBe('rgb(122, 20, 32)');
    expect(
      await page.evaluate(() => document.documentElement.dataset['boardTheme']),
    ).toBeUndefined();
  });

  test('reference island: play to a win, progress is saved, streak starts', async ({ page }) => {
    await page.goto(urlOf(home, 'en'));
    await expect(page.locator('[data-streak]')).toHaveText('Start your streak today');

    await page.goto(urlOf(klondike, 'en'));
    await page.getByRole('button', { name: 'New game' }).click(); // fresh random seed
    const deal = page.getByRole('button', { name: 'Deal next card' });
    await deal.click();
    await expect(page.locator('[data-stat="moves"]')).toHaveText('1');
    await expect(page.locator('[data-stat="score"]')).toHaveText('10');

    // Reload → the game comes back (paused), with the same move count.
    await page.reload();
    await expect(page.locator('[data-stat="moves"]')).toHaveText('1');
    await page.getByRole('button', { name: /Paused/ }).click(); // resume overlay

    for (let i = 0; i < 10; i += 1) {
      if (await page.locator('[data-game-result="won"]').isVisible()) break;
      await deal.click();
    }
    await expect(page.locator('[data-game-result="won"]')).toBeVisible();
    await page.getByRole('button', { name: 'Play again' }).click();
    await expect(page.locator('[data-stat="moves"]')).toHaveText('0');

    await page.goto(urlOf(home, 'en'));
    await expect(page.locator('[data-streak]')).toHaveText('1 day');
  });

  test('undo and pause work through the shell', async ({ page }) => {
    await page.goto(urlOf(klondike, 'en'));
    await page.getByRole('button', { name: 'New game' }).click();
    await page.getByRole('button', { name: 'Deal next card' }).click();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('[data-stat="score"]')).toHaveText('0');
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('status')).toContainText('Paused');
  });

  for (const locale of LOCALES) {
    test(`${locale}: board renders without console errors and fits 375px`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(e.message));
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(urlOf(klondike, locale));
      await expect(page.locator('[data-felt]')).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }
});

test.describe('real data instead of fake numbers', () => {
  test('streak starts at zero in every language and counts are derived from the registry', async ({
    page,
  }) => {
    const games = registry.filter((e) => e.type === 'game').length;
    for (const locale of LOCALES) {
      await page.goto(urlOf(home, locale));
      await expect(page.locator('[data-streak="0"]')).toBeVisible();
      const body = await page.locator('main').innerText();
      expect(body).not.toMatch(/\b15\b/);
      expect(body).not.toMatch(/\b200\b/);
      expect(body).toContain(String(games));
    }
  });

  test('a corrupt streak in localStorage is ignored', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('mindorio:streak', '{"count":"x"}'));
    await page.goto(urlOf(home, 'en'));
    await expect(page.locator('[data-streak="0"]')).toBeVisible();
  });
});

test.describe('font preloads', () => {
  const preloads = async (page: Page, l: Locale): Promise<string[]> => {
    await page.goto(urlOf(home, l));
    return page.$$eval('link[rel="preload"][as="font"]', (els) =>
      els.map((e) => (e as HTMLLinkElement).href),
    );
  };

  test('English preloads only latin; tr/it/pl/pt-br also preload latin-ext', async ({ page }) => {
    const en = await preloads(page, 'en');
    expect(en).toHaveLength(2);
    for (const l of ['tr', 'it', 'pl', 'pt-br'] as const) {
      const other = await preloads(page, l);
      expect(other, l).toHaveLength(4);
      for (const href of en) expect(other).toContain(href); // latin files are shared
    }
  });
});
