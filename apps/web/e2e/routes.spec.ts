import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { allRoutes, HREFLANG, INDEXING, LOCALES, pathOf, registry, SITE } from './registry';

const SHOTS = path.resolve(process.cwd(), '../../test-results/screenshots');

async function hreflangMap(page: Page): Promise<Record<string, string>> {
  return page.$$eval('link[rel="alternate"][hreflang]', (els) =>
    Object.fromEntries(
      els.map((e) => [e.getAttribute('hreflang') ?? '', e.getAttribute('href') ?? '']),
    ),
  );
}

async function checkPage(
  page: Page,
  route: (typeof allRoutes)[number],
  label: 'desktop' | 'mobile',
) {
  const { entry, locale } = route;
  const expected = entry.locales[locale];

  // exactly one H1, with the registry text
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText(expected.h1);

  // unique <title> / description come from the registry (uniqueness itself is asserted in site.spec.ts)
  await expect(page).toHaveTitle(expected.title);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    expected.description,
  );

  // self-referencing canonical
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    `${SITE}${pathOf(entry, locale)}`,
  );

  // <html lang>
  await expect(page.locator('html')).toHaveAttribute('lang', HREFLANG[locale]);

  // robots meta follows the indexing switch
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    INDEXING ? 'index, follow' : 'noindex, nofollow',
  );

  // Open Graph + Twitter
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    expected.title,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    `${SITE}/og-default.png`,
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image',
  );

  if (label === 'desktop') {
    // hreflang: all locales + x-default → /en/ version
    const alts = await hreflangMap(page);
    expect(Object.keys(alts).sort()).toEqual(['en', 'it', 'pl', 'pt-BR', 'tr', 'x-default']);
    for (const l of LOCALES) expect(alts[HREFLANG[l]]).toBe(`${SITE}${pathOf(entry, l)}`);
    expect(alts['x-default']).toBe(`${SITE}${pathOf(entry, 'en')}`);

    // JSON-LD parses, with the types each page kind must have
    const raw = await page.$$eval('script[type="application/ld+json"]', (els) =>
      els.map((e) => e.textContent ?? ''),
    );
    expect(raw.length).toBeGreaterThan(0);
    const types = raw.flatMap((r) => {
      const parsed: unknown = JSON.parse(r);
      return (Array.isArray(parsed) ? parsed : [parsed]).map(
        (p) => (p as { '@type': string })['@type'],
      );
    });
    if (entry.type === 'home')
      expect(types).toEqual(expect.arrayContaining(['Organization', 'WebSite']));
    else expect(types).toContain('BreadcrumbList');
    if (entry.type === 'game') expect(types).toContain('VideoGame');
    if (entry.type === 'brain') expect(types).toContain('WebApplication');
  }
}

for (const route of allRoutes) {
  const { entry, locale } = route;
  const url = pathOf(entry, locale);

  test(`${url}`, async ({ page, request }) => {
    const problems: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') problems.push(`console.error: ${m.text()}`);
    });
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()}`));
    page.on('response', (r) => {
      if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
    });

    // --- desktop ---
    await page.setViewportSize({ width: 1280, height: 800 });
    const res = await page.goto(url, { waitUntil: 'networkidle' });
    expect(res?.status(), 'HTTP status').toBe(200);
    await checkPage(page, route, 'desktop');

    // reciprocal hreflang: every alternate page lists exactly the same set back
    const mine = await hreflangMap(page);
    for (const l of LOCALES) {
      const html = await (await request.get(pathOf(entry, l))).text();
      const theirs = Object.fromEntries(
        [...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g)].map((m) => [
          m[1],
          m[2],
        ]),
      );
      expect(theirs, `hreflang set of ${pathOf(entry, l)} must match ${url}`).toEqual(mine);
    }

    mkdirSync(path.join(SHOTS, locale), { recursive: true });
    await page.screenshot({
      path: path.join(SHOTS, locale, `${entry.id}-desktop.png`),
      fullPage: true,
    });

    // --- mobile (375px): no horizontal scroll ---
    await page.setViewportSize({ width: 375, height: 812 });
    await page.reload({ waitUntil: 'networkidle' });
    await checkPage(page, route, 'mobile');
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth, 'horizontal scroll at 375px').toBeLessThanOrEqual(
      overflow.clientWidth,
    );
    await page.screenshot({
      path: path.join(SHOTS, locale, `${entry.id}-mobile.png`),
      fullPage: true,
    });

    expect(problems, 'console errors / failed requests').toEqual([]);
  });
}

test('registry sanity: every entry produces 5 pages', () => {
  expect(allRoutes).toHaveLength(registry.length * LOCALES.length);
});
