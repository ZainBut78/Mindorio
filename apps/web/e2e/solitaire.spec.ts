import { expect, test, type Page } from '@playwright/test';
import { checkEndScreen } from './endScreen';
import { LOCALES, pathOf, registry, type Locale } from './registry';

const klondike = registry.find((entry) => entry.id === 'game-klondike')!;
const spider = registry.find((entry) => entry.id === 'game-spider')!;
const PHONE = { width: 375, height: 667 };

type Suits = 1 | 2 | 4;
interface Card {
  suit: string;
  rank: number;
  faceUp: boolean;
}
const suitNames = ['S', 'H', 'D', 'C'];

/** "H5 -S4" as cards; the minus means face down. */
const cards = (text: string): Card[] =>
  text
    .split(' ')
    .filter(Boolean)
    .map((name) => ({
      suit: name.replace('-', '')[0]!,
      rank: Number(name.replace('-', '').slice(1)),
      faceUp: !name.startsWith('-'),
    }));

/** Takes the given cards out of the deck. What is left has to go somewhere: see the two tables. */
function restOf(deck: Card[], used: Card[]): Card[] {
  const rest = [...deck];
  for (const card of used) {
    const at = rest.findIndex((other) => other.suit === card.suit && other.rank === card.rank);
    if (at === -1) throw new Error(`${card.suit}${card.rank} is used too often`);
    rest.splice(at, 1);
  }
  return rest;
}
const deckOf = (suits: string[]): Card[] =>
  suits.flatMap((suit) =>
    Array.from({ length: 13 }, (_, i) => ({ suit, rank: i + 1, faceUp: false })),
  );

/** Opens a page with a saved game, so that a test starts from a known table. */
async function openTable(
  page: Page,
  entry: typeof klondike,
  config: { variant: string; drawCount: number; suits: number },
  piles: unknown[],
  locale: Locale = 'en',
): Promise<void> {
  const save = {
    v: 1,
    seed: 1,
    cfg: JSON.stringify({ variant: config.variant }),
    state: JSON.stringify({ seed: 1, config, piles, score: config.variant === 'spider' ? 500 : 0 }),
    moves: 0,
    elapsedMs: 0,
    status: 'idle',
  };
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('table')) localStorage.setItem(key!, value!);
      sessionStorage.setItem('table', 'set');
    },
    [`mindorio:game:${entry.id}`, JSON.stringify(save)],
  );
  await page.goto(pathOf(entry, locale));
  await expect(page.locator('[data-place]').first()).toBeVisible();
}

/** Klondike with these columns. All other cards are in the stock, or already on the foundations. */
async function openKlondike(
  page: Page,
  columns: string[],
  foundationsUpTo = 0,
  locale: Locale = 'en',
): Promise<void> {
  const shown = Array.from({ length: 7 }, (_, i) => cards(columns[i] ?? ''));
  const foundations = suitNames.map((suit) =>
    deckOf([suit])
      .slice(0, foundationsUpTo)
      .map((card) => ({ ...card, faceUp: true })),
  );
  await openTable(
    page,
    klondike,
    { variant: 'klondike', drawCount: 1, suits: 4 },
    [
      { kind: 'stock', cards: restOf(deckOf(suitNames), [...shown.flat(), ...foundations.flat()]) },
      { kind: 'waste', cards: [] },
      ...foundations.map((pile, i) => ({ kind: 'foundation', suit: suitNames[i], cards: pile })),
      ...shown.map((column) => ({ kind: 'column', cards: column })),
    ],
    locale,
  );
}

async function openSpider(page: Page, columns: string[], suits: Suits = 4): Promise<void> {
  const shown = Array.from({ length: 10 }, (_, i) => cards(columns[i] ?? ''));
  const deck = deckOf(Array.from({ length: 8 }, (_, i) => suitNames[i % suits]!));
  await openTable(page, spider, { variant: 'spider', drawCount: 1, suits }, [
    { kind: 'stock', cards: restOf(deck, shown.flat()) },
    ...Array.from({ length: 8 }, () => ({ kind: 'foundation', cards: [] })),
    ...shown.map((column) => ({ kind: 'column', cards: column })),
  ]);
}

const card = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const pile = (page: Page, name: string | RegExp) => page.getByRole('group', { name });
const stat = (page: Page, name: string) => page.locator(`[data-stat="${name}"]`);

async function dragTo(page: Page, name: string, target: string | RegExp): Promise<void> {
  const from = (await card(page, name).boundingBox())!;
  const to = (await pile(page, target).boundingBox())!;
  await page.mouse.move(from.x + 12, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 30, { steps: 4 });
  await page.mouse.move(to.x + 14, to.y + 20, { steps: 8 });
  await page.mouse.up();
}

test.describe('pages', () => {
  for (const entry of [klondike, spider]) {
    for (const locale of LOCALES) {
      test(`${entry.id} ${locale}: no errors, and the whole board is on a phone's first screen`, async ({
        page,
      }) => {
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
        await page.setViewportSize(PHONE);
        await page.goto(pathOf(entry, locale as Locale));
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
    test(`${size.width}x${size.height}: the buttons are on the first screen, under the board`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      for (const entry of [klondike, spider]) {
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
    for (const entry of [klondike, spider]) {
      await page.goto(pathOf(entry, 'en'));
      const board = (await page.locator('[data-game-board]').boundingBox())!;
      expect(board.y + board.height).toBeLessThanOrEqual(800);
    }
  });

  test('all solitaire pages of a language link to each other', async ({ page }) => {
    const pages = registry.filter((e) => /^game-(klondike|spider)/.test(e.id));
    for (const locale of LOCALES) {
      const here = pages.filter((e) => e.locales[locale]);
      expect(here.length).toBe(locale === 'en' ? 4 : 2);
      for (const from of here) {
        await page.goto(pathOf(from, locale));
        for (const to of here)
          await expect(page.locator(`main nav a[href="${pathOf(to, locale)}"]`)).toBeVisible();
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
      await checkEndScreen(page, locale, ['game-lines', 'game-sudoku']);
    });
  }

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
      const board = (await page.locator('[data-felt]').boundingBox())!;
      const boxes = await pile(page, /^Column 1,/)
        .locator('[data-card-corner]')
        .evaluateAll((corners) =>
          corners.map((el) => {
            const { top, bottom, width } = el.getBoundingClientRect();
            const card = el.closest('[data-place]')!.getBoundingClientRect();
            return { top, bottom, width, cardWidth: card.width, cardBottom: card.bottom };
          }),
        );
      expect(boxes).toHaveLength(17);
      for (const [i, box] of boxes.entries()) {
        expect(box.width).toBeLessThanOrEqual(box.cardWidth);
        expect(box.cardBottom).toBeLessThanOrEqual(board.y + board.height);
        // The next card may only cover the empty edge under the letters (a fifth of the line).
        const next = boxes[i + 1];
        if (next) expect(next.top - box.top).toBeGreaterThanOrEqual((box.bottom - box.top) * 0.8);
      }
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
