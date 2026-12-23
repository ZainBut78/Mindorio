import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { allRoutes, pathOf } from './registry';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

/** Every string in a JSON file, however deep it is. */
function stringsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (typeof value !== 'object' || value === null) return [];
  return Object.values(value).flatMap(stringsIn);
}

function sentencesOf(locale: string): string[] {
  const files = [`content/texts/${locale}.json`, `apps/web/messages/${locale}.json`];
  const strings = files.flatMap((file) =>
    stringsIn(JSON.parse(readFileSync(path.join(root, file), 'utf8'))),
  );
  // Short ones can be the same in two languages ("Killer Sudoku"), and {…} is filled in later.
  return strings.filter((text) => text.length > 20 && !text.includes('{'));
}

const decode = (html: string): string =>
  html.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');

test('no page says TODO or "coming soon"', async ({ request }) => {
  for (const { entry, locale } of allRoutes) {
    const url = pathOf(entry, locale);
    const html = await (await request.get(url)).text();
    expect(html.includes('TODO'), `TODO in ${url}`).toBe(false);
    expect(/coming soon/i.test(html), `coming soon in ${url}`).toBe(false);
  }
});

test('every game page links to 3 to 5 other games below its text', async ({ request }) => {
  for (const { entry, locale } of allRoutes.filter((route) => route.entry.type === 'game')) {
    const url = pathOf(entry, locale);
    const html = await (await request.get(url)).text();
    const block = /<nav aria-labelledby="related-games".*?<\/nav>/s.exec(html)?.[0] ?? '';
    const links = [...block.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    expect(links.length, url).toBeGreaterThanOrEqual(3);
    expect(links.length, url).toBeLessThanOrEqual(5);
    expect(new Set([...links, url]).size, url).toBe(links.length + 1);
  }
});

test('no English text on a page in another language', async ({ request }) => {
  const english = sentencesOf('en');
  expect(english.length).toBeGreaterThan(300);
  for (const { entry, locale } of allRoutes) {
    if (locale === 'en') continue;
    const own = new Set(sentencesOf(locale));
    const url = pathOf(entry, locale);
    const html = decode(await (await request.get(url)).text());
    const found = english.filter((text) => !own.has(text) && html.includes(text));
    expect(found, url).toEqual([]);
  }
});
