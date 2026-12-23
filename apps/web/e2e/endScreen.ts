import { expect, type Page } from '@playwright/test';
import { pathOf, registry, type Locale } from './registry';

/** Checks the end screen: time, moves, score, "play again" and links to these two games. */
export async function checkEndScreen(page: Page, locale: Locale, gameIds: string[]) {
  const end = page.locator('[data-game-result]');
  await expect(end).toBeVisible();
  for (const name of ['time', 'moves', 'score']) {
    const value = await page.locator(`[data-stat="${name}"]`).textContent();
    await expect(end.locator('p').nth(1)).toContainText(value!);
  }
  await expect(end.getByRole('button')).toHaveCount(1);
  const links = end.getByRole('link');
  await expect(links).toHaveCount(2);
  const targets = await links.evaluateAll((all) => all.map((link) => link.getAttribute('href')));
  expect(targets).toEqual(
    gameIds.map((id) =>
      pathOf(
        registry.find((entry) => entry.id === id)!,
        locale,
      ),
    ),
  );
  // Nothing may be cut off on a small board.
  const board = (await end.boundingBox())!;
  const parts = [end.locator('p').first(), end.getByRole('button'), links.nth(0), links.nth(1)];
  for (const part of parts) {
    const box = (await part.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(board.y);
    expect(box.y + box.height).toBeLessThanOrEqual(board.y + board.height);
  }
}
