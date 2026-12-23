import { expect, type Locator, type Page } from '@playwright/test';
import { pathOf, registry, type Locale } from './registry';

/** Helpers for the solitaire tests: open a page with a known table, and find cards and piles. */
export const entryOf = (id: string) => registry.find((entry) => entry.id === id)!;
export const klondike = entryOf('game-klondike');
export const spider = entryOf('game-spider');
export const PHONE = { width: 375, height: 667 };

type Suits = 1 | 2 | 4;
interface Card {
  suit: string;
  rank: number;
  faceUp: boolean;
}
export const suitNames = ['S', 'H', 'D', 'C'];

/** "H5 -S4" as cards; the minus means face down. */
export const cards = (text: string): Card[] =>
  text
    .split(' ')
    .filter(Boolean)
    .map((name) => ({
      suit: name.replace('-', '')[0]!,
      rank: Number(name.replace('-', '').slice(1)),
      faceUp: !name.startsWith('-'),
    }));

/** Takes the given cards out of the deck. What is left has to go somewhere: see the two tables. */
export function restOf(deck: Card[], used: Card[]): Card[] {
  const rest = [...deck];
  for (const card of used) {
    const at = rest.findIndex((other) => other.suit === card.suit && other.rank === card.rank);
    if (at === -1) throw new Error(`${card.suit}${card.rank} is used too often`);
    rest.splice(at, 1);
  }
  return rest;
}
export const deckOf = (suits: string[]): Card[] =>
  suits.flatMap((suit) =>
    Array.from({ length: 13 }, (_, i) => ({ suit, rank: i + 1, faceUp: false })),
  );

/** Opens a page with a saved game, so that a test starts from a known table. */
export async function openTable(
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
export async function openKlondike(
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

export async function openSpider(page: Page, columns: string[], suits: Suits = 4): Promise<void> {
  const shown = Array.from({ length: 10 }, (_, i) => cards(columns[i] ?? ''));
  const deck = deckOf(Array.from({ length: 8 }, (_, i) => suitNames[i % suits]!));
  await openTable(page, spider, { variant: 'spider', drawCount: 1, suits }, [
    { kind: 'stock', cards: restOf(deck, shown.flat()) },
    ...Array.from({ length: 8 }, () => ({ kind: 'foundation', cards: [] })),
    ...shown.map((column) => ({ kind: 'column', cards: column })),
  ]);
}

export const card = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const pile = (page: Page, name: string | RegExp) => page.getByRole('group', { name });
export const stat = (page: Page, name: string) => page.locator(`[data-stat="${name}"]`);

export const dragTo = (page: Page, name: string, target: string | RegExp): Promise<void> =>
  dragCard(page, card(page, name), target);

export async function dragCard(
  page: Page,
  dragged: Locator,
  target: string | RegExp,
): Promise<void> {
  const from = (await dragged.boundingBox())!;
  const to = (await pile(page, target).boundingBox())!;
  await page.mouse.move(from.x + 12, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 30, { steps: 4 });
  await page.mouse.move(to.x + 14, to.y + 20, { steps: 8 });
  await page.mouse.up();
}

interface PileText {
  kind: string;
  cards?: string;
  suit?: string;
}
export const columns = (...texts: string[]): PileText[] =>
  texts.map((text) => ({ kind: 'column', cards: text }));
export const foundations = (...texts: string[]): PileText[] =>
  texts.map((text, i) => ({ kind: 'foundation', suit: suitNames[i % 4]!, cards: text }));

/**
 * Opens one of the other games with these piles. Cards that no pile names are put under the cards
 * of pile `restPile`, face down.
 */
export async function openGame(
  page: Page,
  variant: string,
  piles: PileText[],
  restPile: number,
): Promise<void> {
  const shown = piles.map((one) => ({ ...one, cards: cards(one.cards ?? '') }));
  const deck = deckOf(variant === 'forty-thieves' ? [...suitNames, ...suitNames] : suitNames);
  const rest = restOf(
    deck,
    shown.flatMap((one) => one.cards),
  );
  const filled = shown.map((one, i) =>
    i === restPile ? { ...one, cards: [...rest, ...one.cards] } : one,
  );
  const config = { variant, drawCount: 1, suits: 4 };
  await openTable(page, entryOf(`game-${variant}`), config, filled);
}

/** Checks that no card of this column hides the rank and suit of the card below it. */
export async function expectReadable(page: Page, column: RegExp, openCards: number) {
  const board = (await page.locator('[data-felt]').boundingBox())!;
  const boxes = await pile(page, column)
    .locator('[data-card-corner]')
    .evaluateAll((corners) =>
      corners.map((el) => {
        const { top, bottom, width } = el.getBoundingClientRect();
        const card = el.closest('[data-place]')!.getBoundingClientRect();
        return { top, bottom, width, cardWidth: card.width, cardBottom: card.bottom };
      }),
    );
  expect(boxes).toHaveLength(openCards);
  for (const [i, box] of boxes.entries()) {
    expect(box.width).toBeLessThanOrEqual(box.cardWidth);
    expect(box.cardBottom).toBeLessThanOrEqual(board.y + board.height);
    // The next card may only cover the empty edge under the letters (a fifth of the line).
    const next = boxes[i + 1];
    if (next) expect(next.top - box.top).toBeGreaterThanOrEqual((box.bottom - box.top) * 0.8);
  }
}
