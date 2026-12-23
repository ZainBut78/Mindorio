import { type Page } from '@playwright/test';
import { expect, test } from './test';
import { LOCALES, pathOf, registry } from './registry';
import {
  card,
  columns,
  dragCard,
  dragTo,
  expectReadable,
  foundations,
  openGame,
  PHONE,
  pile,
  stat,
} from './solitaireTable';

/** Golf, Scorpion, Forty Thieves, Eight Off and Russian. Klondike and Spider: solitaire.spec.ts. */
const stock = { kind: 'stock' };
const waste = (text = '') => ({ kind: 'waste', cards: text });
const cells = (...texts: string[]) =>
  Array.from({ length: 8 }, (_, i) => ({ kind: 'cell', cards: texts[i] ?? '' }));
const useStock = (page: Page) => page.getByRole('button', { name: /^Stock/ }).click();
const upTo = (suit: string, last: number) =>
  Array.from({ length: last }, (_, i) => `${suit}${i + 1}`).join(' ');

test('Golf: a tap sends a card to the waste, and a wrong card stays', async ({ page }) => {
  await openGame(
    page,
    'golf',
    [stock, waste('S7'), ...columns('D2 H8', 'C11', '', '', '', '', '')],
    0,
  );
  await card(page, 'Jack of clubs').click();
  await expect(page.getByRole('status')).toHaveText('That card cannot move now.');
  await card(page, '8 of hearts').click();
  await expect(pile(page, 'Waste, cards: 2')).toBeVisible();
  await expect(stat(page, 'score')).toHaveText('10');
  await card(page, '8 of hearts').click(); // a card on the waste never leaves it
  await expect(stat(page, 'moves')).toHaveText('1');
});

test('Golf: a stuck game says so, on the first screen of a phone, and Undo brings it back', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  // One card in the stock. Nothing follows it. The other cards lie under the waste.
  await openGame(
    page,
    'golf',
    [
      { kind: 'stock', cards: '-S13' },
      waste('S2'),
      ...columns('H9 H8', 'C5', 'D5', '', '', '', ''),
    ],
    1,
  );
  const message = page.locator('[data-stuck]');
  await expect(message).toHaveCount(0);
  await useStock(page);
  await expect(message).toContainText('No moves left.');
  const box = (await message.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(PHONE.height);
  await message.getByRole('button', { name: 'Undo' }).click();
  await expect(message).toHaveCount(0);
  await expect(pile(page, 'Stock, cards: 1')).toBeVisible();
  await useStock(page);
  await message.getByRole('button', { name: 'New game' }).click();
  await expect(message).toHaveCount(0);
  await expect(pile(page, 'Stock, cards: 16')).toBeVisible();
});

const blockedColumns = columns('S13', 'H13', 'D13', 'C13', 'S11', 'H11', 'D11', 'C11', 'S9', 'H9');

test('Forty Thieves: a stuck game says so', async ({ page }) => {
  const noFoundations = foundations('', '', '', '', '', '', '', '');
  await openGame(
    page,
    'forty-thieves',
    [{ kind: 'stock', cards: '-D7' }, waste('D5'), ...noFoundations, ...blockedColumns],
    1,
  );
  await expect(page.locator('[data-stuck]')).toHaveCount(0);
  await useStock(page);
  await expect(page.locator('[data-stuck]')).toContainText('No moves left.');
  // The waste is not turned over, so its sign is gone from the empty stock.
  await expect(page.getByRole('button', { name: 'Stock, empty' })).toHaveText('');
});

test('Forty Thieves: the second Ace of a suit finds its own foundation', async ({ page }) => {
  await openGame(
    page,
    'forty-thieves',
    [
      stock,
      waste(),
      ...foundations('S1', '', '', '', '', '', '', ''),
      ...columns('S1', ...Array<string>(9).fill('')),
    ],
    0,
  );
  await expect(pile(page, 'Foundation spades 1, cards: 1')).toBeVisible();
  // The other Ace of spades is on its foundation already.
  const ace = pile(page, /^Column 1,/).getByRole('button');
  await dragCard(page, ace, /^Foundation hearts 1/);
  await expect(pile(page, 'Foundation spades 2, cards: 1')).toBeVisible();
});

test('Scorpion: a card takes its whole tail along, and the stock deals three cards', async ({
  page,
}) => {
  await openGame(
    page,
    'scorpion',
    [
      { kind: 'stock', cards: '-H1 -H2 -H3' },
      ...columns('D2 S6 H12 C3', 'S7', '', '', '', '', 'C9'),
    ],
    7,
  );
  await dragTo(page, '6 of spades', /^Column 2/);
  await expect(pile(page, 'Column 2, cards: 4')).toBeVisible();
  await expect(pile(page, 'Column 1, cards: 1')).toBeVisible();
  await useStock(page);
  await expect(card(page, '3 of hearts')).toBeVisible();
  await expect(pile(page, 'Column 3, cards: 1')).toBeVisible();
  await expect(pile(page, 'Stock, empty')).toBeVisible();
});

test('Eight Off: a card goes to a cell and back, by drag, tap and keyboard', async ({ page }) => {
  await openGame(
    page,
    'eight-off',
    [
      ...cells('D9'),
      ...foundations('', '', '', ''),
      ...columns('H9 S4', 'S5', 'C2', '', '', '', '', 'C9'),
    ],
    19,
  );
  await dragTo(page, '4 of spades', 'Free cell 3, empty');
  await expect(pile(page, 'Free cell 3, cards: 1')).toBeVisible();
  await card(page, '4 of spades').click();
  await expect(pile(page, 'Column 2, cards: 2')).toBeVisible();

  await card(page, '2 of clubs').focus();
  await page.keyboard.press('Enter'); // no column takes it, so it goes to the first empty cell
  await expect(pile(page, 'Free cell 2, cards: 1')).toBeVisible();
  await expect(stat(page, 'moves')).toHaveText('3');
});

test('Russian: a tap moves a card from the middle of a column, and a card turns over', async ({
  page,
}) => {
  await openGame(
    page,
    'russian',
    [...foundations('', '', '', ''), ...columns('-D2 S6 H12 C3', 'S7', '', '', '', '', 'C9')],
    10,
  );
  // The top edge of the card: the next card covers its middle.
  await card(page, '6 of spades').click({ position: { x: 10, y: 6 } });
  await expect(pile(page, 'Column 2, cards: 4')).toBeVisible();
  await expect(card(page, '2 of diamonds')).toBeVisible();
  await expect(stat(page, 'score')).toHaveText('5');
});

test('a won game shows the end screen', async ({ page }) => {
  const done = foundations(upTo('S', 13), upTo('H', 13), upTo('D', 13), upTo('C', 12));
  await openGame(page, 'russian', [...done, ...columns('C13', '', '', '', '', '', '')], 0);
  await card(page, 'King of clubs').click();
  await expect(page.locator('[data-game-result="won"]')).toBeVisible();
});

test.describe('375x667: a long column stays readable', () => {
  const open = 'S13 H12 S11 H10 S9 H8 S7 H6 S5 H4 S3 H2 C13 D12 C11 D10';
  const firstCards = (count: number) => open.split(' ').slice(0, count).join(' ');
  const others = (count: number) => columns(...Array<string>(count).fill(''));

  test.beforeEach(({ page }) => page.setViewportSize(PHONE));

  test('Scorpion, 16 open cards', async ({ page }) => {
    const long = columns(`-D1 -D2 -D3 ${firstCards(16)}`);
    await openGame(page, 'scorpion', [stock, ...long, ...others(6)], 0);
    await expectReadable(page, /^Column 1,/, 16);
  });
  test('Forty Thieves, 16 open cards', async ({ page }) => {
    const piles = [stock, waste(), ...foundations('', '', '', '', '', '', '', '')];
    await openGame(page, 'forty-thieves', [...piles, ...columns(firstCards(16)), ...others(9)], 0);
    await expectReadable(page, /^Column 1,/, 16);
  });
  test('Eight Off, 13 open cards', async ({ page }) => {
    const piles = [...cells(), ...foundations('', '', '', '')];
    await openGame(page, 'eight-off', [...piles, ...columns(firstCards(13)), ...others(7)], 19);
    await expectReadable(page, /^Column 1,/, 13);
  });
  test('Russian, 14 open cards on 6 hidden ones', async ({ page }) => {
    const long = columns(`-D1 -D2 -D3 -D4 -D5 -D6 ${firstCards(14)}`);
    await openGame(page, 'russian', [...foundations('', '', '', ''), ...long, ...others(6)], 10);
    await expectReadable(page, /^Column 1,/, 14);
  });
});

test("English-only games: the language switcher goes to that language's Klondike", async ({
  page,
}) => {
  const golf = registry.find((entry) => entry.id === 'game-golf')!;
  const klondike = registry.find((entry) => entry.id === 'game-klondike')!;
  await page.goto(pathOf(golf, 'en'));
  for (const locale of LOCALES.filter((l) => l !== 'en'))
    await expect(
      page.locator(`header a[href="${pathOf(klondike, locale)}"]`).first(),
    ).toBeAttached();
});
