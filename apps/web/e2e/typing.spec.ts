import type { Page } from '@playwright/test';
import { expect, test } from './test';
import { LOCALES, pathOf, registry, type Locale } from './registry';

const typing = registry.find((entry) => entry.id === 'game-typing')!;
const lessons = registry.find((entry) => entry.id === 'game-typing-lessons')!;
const urlOf = (locale: Locale): string => pathOf(typing, locale);

const field = (page: Page) => page.locator('[data-felt] input');
const current = (page: Page) => page.locator('[data-letter="current"]');
const stat = (page: Page, name: string) => page.locator(`[data-stat="${name}"]`);
/** A list of the options. They are in the page twice, but only one is visible. */
const option = (page: Page, name: string) => page.getByRole('combobox', { name });
const result = (page: Page) => page.locator('[data-typing-result]');
const stored = (page: Page, key: string) =>
  page.evaluate((name) => localStorage.getItem(`mindorio:${name}`), key);

/** The next letters to type, from the text for screen readers. */
async function nextLetters(page: Page, count: number): Promise<string> {
  const text = await page.locator('#typing-text').evaluate((element) => element.textContent);
  return text!.slice(0, count);
}

async function typeRight(page: Page, count: number): Promise<void> {
  await field(page).pressSequentially(await nextLetters(page, count));
}

test('shows right, wrong and current letters differently, and Backspace corrects', async ({
  page,
}) => {
  await page.goto(urlOf('en'));
  await field(page).click();
  const text = await nextLetters(page, 4);
  await field(page).pressSequentially(`${text.slice(0, 2)}#`);
  const letters = page.locator('[data-typing-text] span');
  await expect(letters.nth(1)).toHaveClass(/right/);
  await expect(letters.nth(2)).toHaveClass(/wrong/);
  expect(await letters.nth(2).evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe(
    'underline',
  );
  await expect(letters.nth(3)).toHaveAttribute('data-letter', 'current');
  await page.keyboard.press('Backspace');
  await expect(letters.nth(2)).toHaveAttribute('data-letter', 'current');
  await field(page).pressSequentially(text.charAt(2));
  await expect(letters.nth(2)).toHaveClass(/right/);
});

test('the clock starts with the first key, and the result is saved as the best', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(urlOf('en'));
  // From here on the time only moves with `runFor`.
  await page.clock.pauseAt(Date.now() + 60_000);
  await field(page).click();
  await page.clock.runFor(5000);
  await expect(stat(page, 'time')).toHaveText('1:00');
  await typeRight(page, 99);
  // One mistake on the letter that comes now, corrected at once.
  const weak = await nextLetters(page, 1);
  await field(page).pressSequentially('#');
  await page.keyboard.press('Backspace');
  await typeRight(page, 1);
  await page.clock.runFor(30_000);
  await expect(stat(page, 'time')).toHaveText('0:30');
  await page.clock.runFor(31_000);

  // 100 right letters in one minute are 20 WPM, and 100 of 101 keys were right.
  await expect(result(page).locator('dd')).toHaveText(['20', '99%', '1']);
  await expect(result(page).locator('kbd')).toHaveText(weak === ' ' ? 'Space' : weak.toUpperCase());
  await expect(result(page)).toContainText('New best!');
  await expect(result(page).getByRole('link')).toHaveCount(2);
  expect(JSON.parse((await stored(page, 'typing-best'))!)).toEqual({ 'en-60': 20 });
  expect(JSON.parse((await stored(page, 'streak'))!)).toMatchObject({ count: 1 });

  // The player is still typing: this must not start a new test.
  await page.keyboard.type('ab c');
  await expect(result(page)).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(field(page)).toBeFocused();
  await expect(stat(page, 'time')).toHaveText('1:00');
  await expect(stat(page, 'best')).toHaveText('20');

  // Every duration has its own best result.
  await option(page, 'Time').selectOption('180');
  await expect(stat(page, 'time')).toHaveText('3:00');
  await expect(stat(page, 'best')).toHaveText('0');
});

test('blocks paste and turns the help of the phone keyboard off', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(urlOf('en'));
  for (const name of ['autocomplete', 'autocorrect', 'autocapitalize'])
    await expect(field(page)).toHaveAttribute(name, 'off');
  await expect(field(page)).toHaveAttribute('spellcheck', 'false');
  await field(page).click();
  await typeRight(page, 2);
  await page.evaluate(() => navigator.clipboard.writeText('pasted'));
  await page.keyboard.press('Control+V');
  await expect(field(page)).not.toHaveValue(/pasted/);
  await expect(page.locator('[data-typing-text] span').nth(2)).toHaveAttribute(
    'data-letter',
    'current',
  );
});

test('an accent key and its letter count as one letter', async ({ page }) => {
  await page.goto(urlOf('pt-br'));
  await field(page).click();
  const letters = page.locator('[data-typing-text] span');
  const keyboard = await page.context().newCDPSession(page);
  // The keyboard shows the accent first. Nothing is typed yet.
  await keyboard.send('Input.imeSetComposition', { text: '´', selectionStart: 1, selectionEnd: 1 });
  await expect(letters.nth(0)).toHaveAttribute('data-letter', 'current');
  await keyboard.send('Input.imeSetComposition', { text: 'é', selectionStart: 1, selectionEnd: 1 });
  await keyboard.send('Input.insertText', { text: 'é' });
  await expect(field(page)).toHaveValue('é');
  await expect(letters.nth(1)).toHaveAttribute('data-letter', 'current');
});

test('opening another tab ends the test, and it does not count', async ({ page }) => {
  await page.goto(urlOf('en'));
  await field(page).click();
  await typeRight(page, 5);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('[data-left-tab]')).toContainText('another tab');
  expect(await stored(page, 'typing-best')).toBeNull();
  expect(await stored(page, 'streak')).toBeNull();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(field(page)).toBeFocused();
});

test('common words, and no daily game', async ({ page }) => {
  await page.goto(`${urlOf('en')}?daily=1`);
  await expect(page.locator('[data-daily]')).toHaveCount(0);
  await option(page, 'Mode').selectOption('words');
  await expect.poll(() => nextLetters(page, 100)).toMatch(/^[a-z ]+$/);
  for (const name of ['Undo', 'Hint', 'Pause'])
    await expect(page.getByRole('button', { name })).toHaveCount(0);
});

test('with an open phone keyboard the time and the current line stay visible', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(urlOf('tr'));
  await field(page).click();
  // What is left of the screen above a phone keyboard.
  await page.setViewportSize({ width: 375, height: 376 });
  for (let round = 0; round < 4; round += 1) {
    await typeRight(page, 70);
    await expect(current(page)).toBeInViewport({ ratio: 1 });
    await expect(stat(page, 'time')).toBeInViewport({ ratio: 1 });
    const window = (await page.locator('[data-typing-text]').boundingBox())!;
    const letter = (await current(page).boundingBox())!;
    expect(letter.y).toBeGreaterThanOrEqual(window.y);
    expect(letter.y + letter.height).toBeLessThanOrEqual(window.y + window.height);
  }
});

test('the keyboard picture shows the next key, has Q and F, and can be hidden', async ({
  page,
}) => {
  await page.goto(urlOf('tr'));
  const picture = page.locator('[data-keyboard]');
  await expect(picture).toHaveAttribute('data-keyboard', 'tr-q');
  await field(page).click();
  const next = (await nextLetters(page, 1)).toLocaleUpperCase('tr');
  await expect(picture.locator('[data-next-key]').filter({ hasText: next })).toHaveCount(1);
  await option(page, 'Klavye').selectOption('tr-f');
  await expect(picture).toHaveAttribute('data-keyboard', 'tr-f');
  await page.getByRole('button', { name: 'Klavyeyi gizle' }).click();
  await expect(picture).toHaveCount(0);
  await page.reload();
  await expect(picture).toHaveCount(0);
  await page.getByRole('button', { name: 'Klavyeyi göster' }).click();
  await expect(picture).toHaveAttribute('data-keyboard', 'tr-f');
  await page.goto(urlOf('it'));
  await expect(picture).toHaveAttribute('data-keyboard', 'it');
});

test('lessons: an exercise is done with its last letter, and stays done', async ({ page }) => {
  await page.goto(pathOf(lessons, 'tr'));
  await expect(stat(page, 'progress')).toHaveText('0/20');
  await field(page).click();
  await field(page).pressSequentially((await page.locator('#typing-text').textContent())!);
  await expect(result(page)).toContainText('Alıştırma bitti!');
  await expect(stat(page, 'progress')).toHaveText('1/20');
  await page.getByRole('button', { name: 'Sonraki alıştırma' }).click();
  await expect(page.locator('[data-exercise]')).toContainText('2/5');
  await page.reload();
  await expect(page.locator('[data-exercise]')).toContainText('2/5');
  await expect(stat(page, 'progress')).toHaveText('1/20');
  // Each keyboard has its own progress.
  await option(page, 'Klavye').selectOption('tr-f');
  await expect(stat(page, 'progress')).toHaveText('0/20');
  await page.getByRole('button', { name: 'Bütün harfler, Alıştırma 5' }).click();
  await expect(page.locator('[data-exercise]')).toContainText('5/5');
});

for (const locale of LOCALES)
  test(`${locale}: linked from the home and games pages, no errors, fits 375px`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 375, height: 667 });
    for (const id of ['home', 'hub-games']) {
      await page.goto(
        pathOf(
          registry.find((entry) => entry.id === id)!,
          locale,
        ),
      );
      await expect(page.locator(`main a[href="${urlOf(locale)}"]`).first()).toBeVisible();
    }
    await page.goto(urlOf(locale));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(typing.locales[locale]!.h1);
    await field(page).click();
    await typeRight(page, 10);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
