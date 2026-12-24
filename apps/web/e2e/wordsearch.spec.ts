import { type Page } from '@playwright/test';
import { checkEndScreen } from './endScreen';
import { LOCALES, pathOf, registry, type Entry, type Locale } from './registry';
import { expect, test } from './test';

const pages = registry.filter((entry) => entry.engine?.id === 'wordsearch');
const main = pages.find((entry) => entry.id === 'game-wordsearch')!;
const hard = pages.find((entry) => entry.id === 'game-wordsearch-hard')!;
const adults = pages.find((entry) => entry.id === 'game-wordsearch-adults')!;
const PHONE = { width: 375, height: 667 };
const DESKTOP = { width: 1280, height: 800 };

const cell = (page: Page, index: number) => page.locator(`[data-cell="${index}"]`);
const stat = (page: Page, name: string) => page.locator(`[data-stat="${name}"]`);
const listed = (page: Page) => page.locator('[data-word-list] li');
const message = (page: Page) => page.getByRole('status').filter({ hasNot: page.locator('p') });
const chooser = (page: Page, name: string) => page.getByRole('combobox', { name });

async function open(page: Page, entry: Entry = main, locale: Locale = 'en'): Promise<void> {
  await page.goto(pathOf(entry, locale));
}

/** All words of the list with their two ends, read from the grid like a player does. */
async function solve(page: Page): Promise<{ word: string; from: number; to: number }[]> {
  const letters = await page.locator('[data-cell]').allTextContents();
  const language = await page.locator('html').getAttribute('lang');
  const words = (await listed(page).allTextContents()).map((word) =>
    // A found word has ", found" behind it for screen readers.
    word.split(',')[0]!.toLocaleUpperCase(language!),
  );
  const size = Math.sqrt(letters.length);
  const isInside = (n: number) => n >= 0 && n < size;
  return words.map((word) => {
    for (let from = 0; from < letters.length; from += 1) {
      for (const [down, right] of [-1, 0, 1].flatMap((d) => [-1, 0, 1].map((r) => [d, r]))) {
        const last = word.length - 1;
        const row = Math.floor(from / size) + down! * last;
        const column = (from % size) + right! * last;
        if (!isInside(row) || !isInside(column)) continue;
        const step = down! * size + right!;
        if ([...word].every((letter, i) => letters[from + i * step] === letter))
          return { word, from, to: from + last * step };
      }
    }
    throw new Error(`${word} is not in the grid`);
  });
}

async function middleOf(page: Page, index: number) {
  const box = (await cell(page, index).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function drag(page: Page, from: number, to: number): Promise<void> {
  const start = await middleOf(page, from);
  const end = await middleOf(page, to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 6 });
  await page.mouse.up();
}

test.describe('finding words', () => {
  test('a drag marks the word in the grid and crosses it out in the list', async ({ page }) => {
    await open(page);
    const [first] = await solve(page);
    await drag(page, first!.from, first!.to);
    await expect(stat(page, 'found')).toHaveText('1/10');
    await expect(stat(page, 'score')).toHaveText('10');
    await expect(page.locator('[data-found]')).toHaveCount(first!.word.length);
    await expect(listed(page).first()).toHaveCSS('text-decoration-line', 'line-through');
    await expect(cell(page, first!.from)).toHaveAccessibleName(/Found$/);
  });

  test('the other direction and a slightly crooked drag count too', async ({ page }) => {
    await open(page);
    const [first, second] = await solve(page);
    await drag(page, first!.to, first!.from);
    await expect(stat(page, 'found')).toHaveText('1/10');

    const start = await middleOf(page, second!.from);
    const end = await middleOf(page, second!.to);
    const { width } = (await cell(page, 0).boundingBox())!;
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move((start.x + end.x) / 2 + width / 3, (start.y + end.y) / 2 - width / 3);
    await page.mouse.move(end.x + width / 3, end.y + width / 3, { steps: 3 });
    await page.mouse.up();
    await expect(stat(page, 'found')).toHaveText('2/10');
  });

  test('a line without a word changes nothing and says so', async ({ page }) => {
    await open(page);
    await drag(page, 0, 1);
    await expect(message(page)).toHaveText('There is no new word on that line.');
    await expect(stat(page, 'score')).toHaveText('0');
    await expect(page.locator('[data-found]')).toHaveCount(0);
    await expect(page.locator('[aria-selected="true"]')).toHaveCount(0);
  });

  test('two taps: the first and the last letter', async ({ page }) => {
    await open(page);
    const [first] = await solve(page);
    await cell(page, first!.from).click();
    await expect(cell(page, first!.from)).toHaveAttribute('aria-selected', 'true');
    await cell(page, first!.to).click();
    await expect(stat(page, 'found')).toHaveText('1/10');
  });

  test('the keyboard alone finds a word, and Escape cancels', async ({ page }) => {
    await open(page);
    const [first] = await solve(page);
    const size = 12;
    const goTo = async (from: number, to: number) => {
      const down = Math.floor(to / size) - Math.floor(from / size);
      const right = (to % size) - (from % size);
      for (let i = 0; i < Math.abs(down); i += 1)
        await page.keyboard.press(down > 0 ? 'ArrowDown' : 'ArrowUp');
      for (let i = 0; i < Math.abs(right); i += 1)
        await page.keyboard.press(right > 0 ? 'ArrowRight' : 'ArrowLeft');
    };
    await page.getByRole('grid').focus();
    await goTo(0, first!.from);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(page.locator('[aria-selected="true"]')).toHaveCount(0);
    await page.keyboard.press('Space');
    await goTo(first!.from, first!.to);
    await expect(page.locator('[aria-selected="true"]')).toHaveCount(first!.word.length);
    await page.keyboard.press('Enter');
    await expect(stat(page, 'found')).toHaveText('1/10');
  });

  test('the hint marks the first letter of a word that is not found yet', async ({ page }) => {
    await open(page);
    const [first, second] = await solve(page);
    const hint = page.getByRole('button', { name: 'Hint', exact: true });
    await hint.click();
    await expect(cell(page, first!.from)).toHaveAttribute('data-hint', '');
    await expect(page.locator('[data-hint]')).toHaveCount(1);
    await drag(page, first!.from, first!.to);
    await expect(page.locator('[data-hint]')).toHaveCount(0);
    await hint.click();
    await expect(cell(page, second!.from)).toHaveAttribute('data-hint', '');
  });

  test('Undo takes a word back, and a reload keeps the found words', async ({ page }) => {
    await open(page);
    const [first, second] = await solve(page);
    await drag(page, first!.from, first!.to);
    await drag(page, second!.from, second!.to);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(stat(page, 'found')).toHaveText('1/10');
    await page.reload();
    await expect(stat(page, 'found')).toHaveText('1/10');
    expect((await solve(page))[0]).toEqual(first);
  });
});

test.describe('winning', () => {
  for (const locale of LOCALES) {
    test(`${locale}, 375x667: all words found shows the end screen`, async ({ page }) => {
      await page.setViewportSize(PHONE);
      await open(page, main, locale);
      for (const { from, to } of await solve(page)) await drag(page, from, to);
      await checkEndScreen(page, locale, main.id);
    });
  }

  test('the hard level hides words backwards too, and can be won', async ({ page }) => {
    await open(page, hard);
    const words = await solve(page);
    expect(words).toHaveLength(14);
    for (const { from, to } of words) await drag(page, from, to);
    await expect(page.locator('[data-game-result="won"]')).toBeVisible();
  });
});

test.describe('theme and level', () => {
  test('the player can change both, and New game and a reload keep them', async ({ page }) => {
    await open(page);
    await chooser(page, 'Theme').selectOption('Music');
    await chooser(page, 'Level').selectOption('Easy');
    await expect(page.locator('[data-cell]')).toHaveCount(100);
    await expect(listed(page)).toHaveCount(8);
    await page.getByRole('button', { name: 'New game', exact: true }).click();
    await expect(page.locator('[data-settings]')).toHaveText('Music · Easy');
    const [first] = await solve(page);
    await drag(page, first!.from, first!.to);
    await page.reload();
    await expect(page.locator('[data-settings]')).toHaveText('Music · Easy');
  });

  test('changing during a game asks first', async ({ page }) => {
    await open(page);
    const [first] = await solve(page);
    await drag(page, first!.from, first!.to);
    page.once('dialog', (dialog) => dialog.dismiss());
    await chooser(page, 'Theme').selectOption('Music');
    await expect(stat(page, 'found')).toHaveText('1/10');
    await expect(chooser(page, 'Theme')).toHaveValue('nature');
    page.once('dialog', (dialog) => dialog.accept());
    await chooser(page, 'Theme').selectOption('Music');
    await expect(stat(page, 'found')).toHaveText('0/10');
  });

  test('?daily=1: the same grid for everyone, without options', async ({ page, browser }) => {
    const url = `${pathOf(main, 'en')}?daily=1`;
    const other = await (await browser.newContext()).newPage();
    const lettersOf = async (one: Page) => {
      await one.goto(url);
      await expect(one.locator('[data-daily]')).toBeVisible();
      return (await one.locator('[data-cell]').allTextContents()).join('');
    };
    expect(await lettersOf(page)).toBe(await lettersOf(other));
    await expect(chooser(page, 'Theme')).toHaveCount(0);
  });
});

test.describe('layout', () => {
  for (const entry of pages) {
    for (const locale of LOCALES.filter((one) => entry.locales[one])) {
      test(`${entry.id} ${locale}, 375x667: grid and word list on the first screen, no errors`, async ({
        page,
      }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (one) => one.type() === 'error' && errors.push(one.text()));
        await page.setViewportSize(PHONE);
        await open(page, entry, locale);
        const grid = (await page.getByRole('grid').boundingBox())!;
        const count = Math.sqrt(await page.locator('[data-cell]').count());
        if (count < 14) expect(grid.width / count).toBeGreaterThanOrEqual(26);
        expect(grid.x + grid.width).toBeLessThanOrEqual(PHONE.width);
        const stats = (await stat(page, 'found').boundingBox())!;
        expect(stats.y + stats.height).toBeLessThanOrEqual(grid.y);

        const list = (await page.locator('[data-word-list]').boundingBox())!;
        expect(list.y).toBeGreaterThanOrEqual(grid.y + grid.height);
        expect(list.y - (grid.y + grid.height)).toBeLessThanOrEqual(40);
        // Hard has 14 words. There the last lines may be below the first screen.
        const visibleList = count < 14 ? list.height : list.height / 2;
        expect(list.y + visibleList).toBeLessThanOrEqual(PHONE.height);
        const words = await listed(page).evaluateAll((all) =>
          all.map((word) => ({
            left: word.getBoundingClientRect().left,
            fontSize: parseFloat(getComputedStyle(word).fontSize),
            isCut: word.scrollWidth > word.clientWidth,
          })),
        );
        expect(new Set(words.map((word) => word.left)).size).toBe(3);
        for (const word of words) {
          expect(word.fontSize).toBeGreaterThanOrEqual(14);
          expect(word.isCut).toBe(false);
        }
        const toolbar = page
          .locator('section:visible')
          .filter({ has: page.getByRole('radiogroup') });
        const bar = (await toolbar.boundingBox())!;
        expect(bar.y).toBeGreaterThanOrEqual(list.y + list.height);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        expect(errors).toEqual([]);
      });
    }
  }

  for (const locale of LOCALES) {
    test(`${locale}, 1280x800: whole grid on the first screen, list on the right`, async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP);
      await open(page, main, locale);
      const board = (await page.locator('[data-game-board]').boundingBox())!;
      const list = (await page.locator('[data-word-list]').boundingBox())!;
      const print = (await page.locator('[data-print]:visible').boundingBox())!;
      expect(board.y + board.height).toBeLessThanOrEqual(DESKTOP.height);
      expect(list.x).toBeGreaterThanOrEqual(board.x + board.width);
      expect(print.y + print.height).toBeLessThanOrEqual(DESKTOP.height);
      const toolbar = page.locator('section').filter({ has: page.getByRole('radiogroup') });
      const bar = (await toolbar.filter({ visible: true }).boundingBox())!;
      for (const button of await toolbar.locator('button:visible').all()) {
        const box = (await button.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(bar.x + bar.width);
      }
    });
  }

  test('the page for adults has larger letters in its cells', async ({ page }) => {
    const letterShare = async (entry: Entry) => {
      await open(page, entry);
      return cell(page, 0).evaluate(
        (el) => parseFloat(getComputedStyle(el).fontSize) / el.getBoundingClientRect().width,
      );
    };
    await page.setViewportSize(PHONE);
    expect(await letterShare(adults)).toBeGreaterThan((await letterShare(main)) * 1.2);
    expect(await listed(page).count()).toBe(10);
  });
});

test('the daily game keeps the whole word list on the first screen of a small phone', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  for (const locale of LOCALES) {
    await page.goto(`${pathOf(main, locale)}?daily=1`);
    const box = (await page.locator('[data-word-list]').boundingBox())!;
    expect(box.y + box.height, locale).toBeLessThanOrEqual(PHONE.height);
  }
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: PHONE });

  test('a finger on the grid marks letters and does not scroll the page', async ({ page }) => {
    await open(page);
    const [first] = await solve(page);
    // Real touch input, so that the browser itself decides whether it scrolls.
    const client = await page.context().newCDPSession(page);
    const touch = (type: string, points: { x: number; y: number }[]) =>
      client.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: points });
    const swipe = async (from: { x: number; y: number }, to: { x: number; y: number }) => {
      await touch('touchStart', [from]);
      for (let i = 1; i <= 8; i += 1)
        await touch('touchMove', [
          { x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 },
        ]);
      await touch('touchEnd', []);
    };
    const scrolled = () => page.evaluate(() => window.scrollY);

    await swipe(await middleOf(page, first!.from), await middleOf(page, first!.to));
    await expect(stat(page, 'found')).toHaveText('1/10');
    await swipe(await middleOf(page, 135), await middleOf(page, 3));
    expect(await scrolled()).toBe(0);
    // The same swipe on the title does scroll.
    await swipe({ x: 180, y: 200 }, { x: 180, y: 20 });
    await expect.poll(scrolled).toBeGreaterThan(0);
  });
});

test.describe('printing', () => {
  /** "/Type /Page" marks one page in a PDF file. */
  const pageCount = (pdf: Buffer) => pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length;

  test('the button prints', async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => document.documentElement.setAttribute('data-printed', '');
    });
    await open(page);
    await page.getByRole('button', { name: 'Print this puzzle' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-printed', '');
  });

  for (const entry of [main, hard, adults]) {
    test(`${entry.id}: one page with the puzzle and one with the answers`, async ({ page }) => {
      await open(page, entry);
      const words = await solve(page);
      for (const format of ['A4', 'Letter'])
        expect(pageCount(await page.pdf({ format })), format).toBe(2);

      await page.emulateMedia({ media: 'print' });
      const listSize = await page
        .locator('[data-print-sheet] li')
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      // 14pt in CSS pixels.
      expect(listSize).toBeGreaterThanOrEqual((14 * 96) / 72);
      for (const other of ['header', 'footer', 'main', 'aside'])
        await expect(page.locator(other).first()).toBeHidden();
      const [puzzle, answers] = await page.locator('[data-print-sheet] section').all();
      await expect(puzzle!.getByText(/☐/)).toHaveCount(words.length);
      const colours = await answers!
        .locator('span')
        .evaluateAll((all) => all.map((letter) => getComputedStyle(letter).color));
      const answerCells = colours.flatMap((colour, i) => (colour === 'rgb(0, 0, 0)' ? [i] : []));
      const size = Math.sqrt(colours.length);
      const expected = new Set<number>();
      for (const { word, from, to } of words) {
        const step = (to - from) / (word.length - 1);
        for (let i = 0; i < word.length; i += 1) expected.add(from + i * step);
      }
      expect(size % 1).toBe(0);
      expect(answerCells).toEqual([...expected].sort((a, b) => a - b));
    });
  }
});

test('the home card opens the game, and the pages of a language link to each other', async ({
  page,
}) => {
  for (const locale of LOCALES) {
    await page.goto(`/${locale}/`);
    await expect(page.locator(`main a[href="${pathOf(main, locale)}"]`)).toBeVisible();
    const here = pages.filter((entry) => entry.locales[locale]);
    if (here.length < 2) continue;
    for (const from of here) {
      await open(page, from, locale);
      for (const to of here)
        await expect(
          page.locator(`main nav[aria-label] a[href="${pathOf(to, locale)}"]`),
        ).toBeVisible();
    }
  }
});
