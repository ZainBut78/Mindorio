import { expect, type Page } from '@playwright/test';
import { pathOf, registry, type Locale } from './registry';

/** The two games that the end screen offers. */
export async function nextGames(page: Page, locale: Locale) {
  const links = page.locator('[data-game-result]').getByRole('link');
  await expect(links).toHaveCount(2);
  const paths = await links.evaluateAll((all) => all.map((link) => link.getAttribute('href')));
  return paths.map((path) =>
    registry.find((entry) => entry.locales[locale] && pathOf(entry, locale) === path)!,
  );
}

/** Checks the end screen of one game: time, moves, score, "play again" and two other games. */
export async function checkEndScreen(page: Page, locale: Locale, gameId: string) {
  const end = page.locator('[data-game-result]');
  await expect(end).toBeVisible();
  // Word Search has no "Moves" in its stats line, because "Found" says the same.
  const hasMoves = (await page.locator('[data-stat="moves"]').count()) > 0;
  for (const name of hasMoves ? ['time', 'moves', 'score'] : ['time', 'score']) {
    const value = await page.locator(`[data-stat="${name}"]`).textContent();
    await expect(end.locator('p').nth(1)).toContainText(value!);
  }
  await expect(end.getByRole('button')).toHaveCount(1);
  const links = end.getByRole('link');
  const [first, second] = await nextGames(page, locale);
  const engineId = registry.find((entry) => entry.id === gameId)!.engine!.id;
  const hasFamily = registry.some(
    (entry) => entry.engine?.id === engineId && entry.id !== gameId && entry.locales[locale],
  );
  expect(first!.id).not.toBe(gameId);
  if (hasFamily) expect(first!.engine!.id).toBe(engineId);
  expect(second!.engine!.id).not.toBe(engineId);
  expect(second!.id).not.toBe(first!.id);
  // Nothing may be cut off on a small board.
  const board = (await end.boundingBox())!;
  const parts = [end.locator('p').first(), end.getByRole('button'), links.nth(0), links.nth(1)];
  for (const part of parts) {
    const box = (await part.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(board.y);
    expect(box.y + box.height).toBeLessThanOrEqual(board.y + board.height);
  }
}
