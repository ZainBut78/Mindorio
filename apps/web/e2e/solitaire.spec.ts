import { type Page } from '@playwright/test';
import { expect, test } from './test';
import { checkEndScreen, nextGames } from './endScreen';
import { LOCALES, pathOf, registry } from './registry';
import {
  card,
  dragTo,
  expectReadable,
  klondike,
  openKlondike,
  openSpider,
  PHONE,
  pile,
  spider,
  stat,
} from './solitaireTable';

const solitairePages = registry.filter((entry) => entry.engine?.id === 'solitaire');

test.describe('pages', () => {
  for (const entry of solitairePages) {
    for (const locale of LOCALES.filter((l) => entry.locales[l])) {
      test(`${entry.id} ${locale}: no errors, and the whole board is on a phone's first screen`, async ({
        page,
      }) => {
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
        await page.setViewportSize(PHONE);
        await page.goto(pathOf(entry, locale));
        const board = (await page.locator('[data-game-board]').boundingBox())!;
        expect(board.y + board.height).toBeLessThanOrEqual(667);
        for (const one of await page.locator('[data-pile]').all()) {
          const box = (await one.boundingBox())!;
          expect(box.x).toBeGreaterThanOrEqual(board.x);
          expect(box.x + box.width).toBeLessThanOrEqual(board.x + board.width);
        }
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        expect(errors).toEqual([]);
      });
    }
  }

  for (const size of [PHONE, { width: 390, height: 844 }]) {
    test(`${size.width}x${size.height}: the buttons are on the first screen, on every solitaire page`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      for (const entry of solitairePages) {
        await page.goto(pathOf(entry, 'en'));
        const board = (await page.locator('[data-game-board]').boundingBox())!;
        for (const name of ['Undo', 'Hint', 'New game']) {
          const button = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
          expect(button.y).toBeGreaterThanOrEqual(board.y + board.height);
          expect(button.y + button.height).toBeLessThanOrEqual(size.height);
        }
      }
    });
  }

  test('1280x800: the board is on the first screen', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const entry of solitairePages) {
      await page.goto(pathOf(entry, 'en'));
      const board = (await page.locator('[data-game-board]').boundingBox())!;
      expect(board.y + board.height).toBeLessThanOrEqual(800);
    }
  });

  test('all solitaire pages of a language link to each other, and the Games page to all', async ({
    page,
  }) => {
    const gamesPage = registry.find((e) => e.id === 'hub-games')!;
    for (const locale of LOCALES) {
      const here = solitairePages.filter((e) => e.locales[locale]);
      expect(here.length).toBe(locale === 'en' ? 9 : 2);
      await page.goto(pathOf(gamesPage, locale));
      for (const to of here)
        await expect(page.locator(`main a[href="${pathOf(to, locale)}"]`)).toBeVisible();
      for (const from of here) {
        await page.goto(pathOf(from, locale));
        for (const to of here)
          await expect(
            page.locator(`main nav[aria-label] a[href="${pathOf(to, locale)}"]`),
          ).toBeVisible();
      }
    }
  });

  test("home: the Spider card opens the page, Today's challenges and the big button today's game", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/en/');
    const spiderPage = pathOf(spider, 'en');
    await expect(page.getByRole('link', { name: /Spider.*1, 2 or 4 suits/ })).toHaveAttribute(
      'href',
      spiderPage,
    );
    await expect(page.getByRole('link', { name: /Spider · 1 suit/ })).toHaveAttribute(
      'href',
      `${spiderPage}?daily=1`,
    );
    await expect(page.getByRole('link', { name: /Play today/ })).toHaveAttribute(
      'href',
      `${spiderPage}?daily=1`,
    );
  });

  test('each Spider page starts with its own number of suits', async ({ page }) => {
    for (const [id, name] of [
      ['game-spider', '1 suit'],
      ['game-spider-2', '2 suits'],
      ['game-spider-4', '4 suits'],
    ]) {
      await page.goto(
        pathOf(
          registry.find((e) => e.id === id)!,
          'en',
        ),
      );
      await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    }
  });
});

test.describe('playing', () => {
  test('a tap sends a card to its best place, and the card below turns over', async ({ page }) => {
    await openKlondike(page, ['-H9 S1', 'S13', 'D13']);
    await card(page, 'Ace of spades').click();
    await expect(pile(page, 'Foundation spades, cards: 1')).toBeVisible();
    await expect(card(page, '9 of hearts')).toBeVisible();
    await expect(stat(page, 'score')).toHaveText('15');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(pile(page, 'Column 1, cards: 2, face down: 1')).toBeVisible();
    await expect(stat(page, 'score')).toHaveText('0');
  });

  test('a run can be dragged; the click after a drag does not move it again', async ({ page }) => {
    await openKlondike(page, ['S7 H6', 'D8', 'H8']);
    await dragTo(page, '7 of spades', /^Column 3/);
    await expect(pile(page, 'Column 3, cards: 3')).toBeVisible();
    await expect(pile(page, 'Column 1, empty')).toBeVisible();
    await expect(stat(page, 'moves')).toHaveText('1');
  });

  test('a card dropped on a wrong pile goes back', async ({ page }) => {
    await openKlondike(page, ['S7 H6', 'C9']);
    const before = await card(page, '6 of hearts').boundingBox();
    await dragTo(page, '6 of hearts', /^Column 2/);
    await expect(stat(page, 'moves')).toHaveText('0');
    await expect(page.getByRole('status')).toHaveText('That card cannot move now.');
    expect(await card(page, '6 of hearts').boundingBox()).toEqual(before);
  });

  test('a card may be dropped on any foundation', async ({ page }) => {
    await openKlondike(page, ['S1']);
    await dragTo(page, 'Ace of spades', /^Foundation clubs/);
    await expect(pile(page, 'Foundation spades, cards: 1')).toBeVisible();
  });

  test('a tap on a foundation does nothing, a drag takes the card back', async ({ page }) => {
    await openKlondike(page, ['H4', 'D4'], 3);
    await card(page, '3 of spades').click();
    await expect(stat(page, 'moves')).toHaveText('0');
    await expect(stat(page, 'score')).toHaveText('0');
    await expect(pile(page, 'Foundation spades, cards: 3')).toBeVisible();

    await dragTo(page, '3 of spades', /^Column 1/);
    await expect(pile(page, 'Column 1, cards: 2')).toBeVisible();
    await expect(stat(page, 'score')).toHaveText('-15');
  });

  test('the keyboard alone can play: arrows, Space, Enter and Escape', async ({ page }) => {
    await openKlondike(page, ['S7 H6', 'C7', 'S1']);
    await page.locator('[data-place][tabindex="0"]').focus();
    await page.keyboard.press('ArrowDown');
    await expect(card(page, '6 of hearts')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(card(page, '7 of spades')).toBeFocused();
    await page.keyboard.press('ArrowDown');

    await page.keyboard.press('Space');
    await expect(card(page, '6 of hearts')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('status')).toContainText('6 of hearts picked up');
    await page.keyboard.press('Escape');
    await expect(card(page, '6 of hearts')).not.toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await expect(pile(page, 'Column 2, cards: 2')).toBeVisible();

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(pile(page, 'Foundation spades, cards: 1')).toBeVisible();
    // The card is gone, but the keyboard stays on the table.
    await expect(page.locator('[data-place]:focus')).toHaveCount(1);
  });

  test('the hint marks the card and its new place', async ({ page }) => {
    await openKlondike(page, ['-H9 H6', 'S7']);
    await page.getByRole('button', { name: 'Hint' }).click();
    await expect(page.locator('[data-hint]')).toHaveCount(2);
  });

  test('the hint says when no move helps', async ({ page }) => {
    await openSpider(page, ['S9', 'H9']);
    await page.getByRole('button', { name: 'Hint' }).click();
    await expect(page.getByRole('status')).toContainText('No helpful move found');
  });

  test('Spider: no new row while a column is empty', async ({ page }) => {
    await openSpider(page, ['S9', 'H9']);
    await page.getByRole('button', { name: /^Stock/ }).click();
    await expect(page.getByRole('status')).toContainText('every empty column');
    await expect(stat(page, 'moves')).toHaveText('0');
  });

  test('Spider: a finished run leaves the board', async ({ page }) => {
    const run = Array.from({ length: 12 }, (_, i) => `S${13 - i}`).join(' ');
    await openSpider(page, [`-H4 ${run}`, 'S1']);
    await card(page, 'Ace of spades').click();
    await expect(page.getByRole('img', { name: 'Finished runs: 1/8' })).toBeAttached();
    await expect(card(page, '4 of hearts')).toBeVisible();
    await expect(stat(page, 'score')).toHaveText('599');
  });

  for (const locale of LOCALES) {
    test(`${locale}, 375x667: the end screen shows the numbers and two other games`, async ({
      page,
    }) => {
      await page.setViewportSize(PHONE);
      await openKlondike(page, ['S13', 'H13', 'D13', 'C13'], 12, locale);
      // A tap on each King, by place, because the card names differ per language.
      for (const column of [6, 7, 8, 9]) await page.locator(`[data-place="${column}-0"]`).click();
      await checkEndScreen(page, locale, 'game-klondike');
    });
  }

  test('the end screen does not always offer the same two games', async ({ page }) => {
    const offers = new Set<string>();
    // 8 other solitaires and 2 other families: the same pair 6 times in a row is next to impossible.
    for (let game = 0; game < 6; game += 1) {
      await openKlondike(page, ['S13', 'H13', 'D13', 'C13'], 12);
      await page.evaluate(() => sessionStorage.clear());
      for (const suit of ['spades', 'hearts', 'diamonds', 'clubs'])
        await card(page, `King of ${suit}`).click();
      offers.add((await nextGames(page, 'en')).map((entry) => entry.id).join());
    }
    expect(offers.size).toBeGreaterThan(1);
  });

  test('Klondike finishes by itself when every card is face up, and counts for the streak', async ({
    page,
  }) => {
    await openKlondike(page, ['S13 H12', 'H13 S12', 'D13 C12', 'C13 D12'], 11);
    const streak = page.locator('[data-streak]');
    await expect(streak).toHaveText('Start your streak today');
    await page.getByRole('button', { name: 'Finish the game' }).click();
    await expect(page.locator('[data-game-result="won"]')).toBeVisible();
    // The panel changes on this page, without a reload.
    await expect(streak).toHaveText('1 day');
    await expect(stat(page, 'score')).toHaveText('80');
    await page.getByRole('button', { name: 'Play again' }).click();
    await expect(stat(page, 'moves')).toHaveText('0');
    await expect(page.getByRole('button', { name: 'Finish the game' })).toHaveCount(0);
    await page.goto('/en/');
    await expect(page.locator('[data-streak]')).toHaveText('1 day');
  });
});

test.describe('options', () => {
  const draw = (page: Page, count: 1 | 3) =>
    page.getByRole('button', { name: `Draw ${count}`, exact: true });
  const useStock = (page: Page) => page.getByRole('button', { name: /^Stock/ }).click();

  test('Draw 3 starts a new game, asks first when one is in progress, and is kept', async ({
    page,
  }) => {
    await page.goto(pathOf(klondike, 'en'));
    await draw(page, 3).click(); // no question: nothing was played yet
    await expect(draw(page, 3)).toHaveAttribute('aria-pressed', 'true');
    await useStock(page);
    await expect(pile(page, 'Waste, cards: 3')).toBeVisible();

    page.once('dialog', (dialog) => dialog.dismiss());
    await draw(page, 1).click();
    await expect(draw(page, 3)).toHaveAttribute('aria-pressed', 'true');
    await expect(stat(page, 'moves')).toHaveText('1');

    await page.reload();
    await expect(draw(page, 3)).toHaveAttribute('aria-pressed', 'true');
    await expect(pile(page, 'Waste, cards: 3')).toBeVisible();

    await page.getByRole('button', { name: /Paused/ }).click();
    page.once('dialog', (dialog) => dialog.accept());
    await draw(page, 1).click();
    await expect(draw(page, 1)).toHaveAttribute('aria-pressed', 'true');
    await expect(stat(page, 'moves')).toHaveText('0');
  });

  test('New game keeps the chosen option', async ({ page }) => {
    await page.goto(pathOf(klondike, 'en'));
    await draw(page, 3).click();
    await page.getByRole('button', { name: 'New game' }).click();
    await expect(draw(page, 3)).toHaveAttribute('aria-pressed', 'true');
  });

  test('the daily game has no options: it is the same for everyone', async ({ page }) => {
    await page.goto(`${pathOf(spider, 'en')}?daily=1`);
    await expect(page.locator('[data-daily]')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Number of suits' })).toHaveCount(0);
  });
});

test.describe('readable and calm', () => {
  // 5 hidden cards and 17 open ones: longer than nearly every real column.
  const longColumn =
    '-D1 -D2 -D3 -D4 -D5 S13 H12 S11 H10 S9 H8 S7 H6 S5 H4 S3 H2 C13 D12 C11 D10 C9';

  for (const [name, size, largeText] of [
    ['375x667', PHONE, false],
    ['375x667 with large text', PHONE, true],
    ['1280x800', { width: 1280, height: 800 }, false],
  ] as const) {
    test(`${name}: every rank and suit of a long Spider column stays readable`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await openSpider(page, [longColumn]);
      if (largeText)
        await page.evaluate(() => (document.documentElement.dataset['largeText'] = 'true'));
      if (size === PHONE && !largeText) {
        const whole = (await page.locator('[data-game-board]').boundingBox())!;
        expect(whole.y + whole.height).toBeLessThanOrEqual(PHONE.height);
      }
      await expectReadable(page, /^Column 1,/, 17);
    });
  }

  for (const size of [PHONE, { width: 1280, height: 800 }]) {
    test(`${size.width}px: large text makes rank and suit bigger, and they still fit`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await openSpider(page, ['S10', 'H10', 'S13']);
      const corner = page.locator('[data-card-corner]').first();
      const fontSize = () => corner.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      const normal = await fontSize();
      expect(normal).toBeGreaterThanOrEqual(12);
      await page.evaluate(() => (document.documentElement.dataset['largeText'] = 'true'));
      expect(await fontSize()).toBeGreaterThan(normal * 1.15);
      const text = (await corner.boundingBox())!;
      const whole = (await card(page, '10 of spades').boundingBox())!;
      expect(text.x + text.width).toBeLessThanOrEqual(whole.x + whole.width);
    });
  }

  test('cards glide, but not when the player prefers reduced motion', async ({ page }) => {
    const moving = () =>
      page.evaluate(
        () => document.querySelector('[data-pile="2"]')!.getAnimations({ subtree: true }).length,
      );
    await openKlondike(page, ['S1', 'H1']);
    const count = await page.evaluate(() => {
      const ace = document.querySelector<HTMLElement>('[aria-label="Ace of spades"]')!;
      ace.click();
      return new Promise<number>((done) =>
        requestAnimationFrame(() =>
          done(document.querySelector('[data-pile="2"]')!.getAnimations({ subtree: true }).length),
        ),
      );
    });
    expect(count).toBeGreaterThan(0);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Undo' }).click();
    await card(page, 'Ace of spades').click();
    expect(await moving()).toBe(0);
    await expect(pile(page, 'Foundation spades, cards: 1')).toBeVisible();
  });
});
