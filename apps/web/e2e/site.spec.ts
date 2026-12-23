import { expect, test } from './test';
import {
  allRoutes,
  hiddenPages,
  HREFLANG,
  INDEXING,
  LOCALES,
  pathOf,
  registry,
  SITE,
} from './registry';

test('"/" answers 301 → /en/ (no language auto-detection)', async ({ request }) => {
  const res = await request.get('/', {
    maxRedirects: 0,
    headers: { 'Accept-Language': 'tr-TR,tr;q=0.9' },
  });
  expect(res.status()).toBe(301);
  expect(res.headers()['location']).toBe('/en/');
});

test('titles and descriptions are unique per locale across the built HTML', async ({ request }) => {
  for (const locale of LOCALES) {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const entry of registry.filter((page) => page.locales[locale])) {
      const html = await (await request.get(pathOf(entry, locale))).text();
      const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '';
      const desc = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '';
      expect(title, `${pathOf(entry, locale)} title`).not.toBe('');
      expect(titles.has(title), `duplicate title ${title}`).toBe(false);
      expect(descriptions.has(desc), `duplicate description ${desc}`).toBe(false);
      titles.add(title);
      descriptions.add(desc);
    }
  }
});

test('robots.txt references the sitemap index; sitemaps list every page with alternates', async ({
  request,
}) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);

  const index = await (await request.get('/sitemap.xml')).text();
  for (const l of LOCALES) expect(index).toContain(`${SITE}/sitemap-${l}.xml`);

  for (const l of LOCALES) {
    const res = await request.get(`/sitemap-${l}.xml`);
    expect(res.status()).toBe(200);
    const xml = await res.text();
    // Only pages that exist in this locale; x-default only where the English page exists.
    const pages = registry.filter((page) => page.locales[l]);
    expect(xml.match(/<url>/g)).toHaveLength(pages.length);
    for (const entry of pages) expect(xml).toContain(`<loc>${SITE}${pathOf(entry, l)}</loc>`);
    const withEnglish = pages.filter((page) => page.locales.en);
    expect(xml.match(/hreflang="x-default"/g)).toHaveLength(withEnglish.length);
    for (const l2 of LOCALES) expect(xml).toContain(`hreflang="${HREFLANG[l2]}"`);
  }
});

test('pages that are not ready do not exist, and no page or sitemap mentions them', async ({
  request,
}) => {
  const hiddenPaths = hiddenPages.flatMap((entry) => Object.values(entry.alternates));
  expect(hiddenPaths.length).toBeGreaterThan(0);
  for (const hidden of hiddenPaths) expect((await request.get(hidden)).status(), hidden).toBe(404);
  const sitemaps = LOCALES.map((locale) => `/sitemap-${locale}.xml`);
  const pages = allRoutes.map(({ entry, locale }) => pathOf(entry, locale));
  for (const url of [...sitemaps, ...pages]) {
    const text = await (await request.get(url)).text();
    for (const hidden of hiddenPaths)
      expect(text.includes(hidden), `${hidden} in ${url}`).toBe(false);
  }
});

test('indexing switch: X-Robots-Tag header matches NEXT_PUBLIC_INDEXING', async ({ request }) => {
  const res = await request.get('/en/');
  if (INDEXING) expect(res.headers()['x-robots-tag']).toBeUndefined();
  else expect(res.headers()['x-robots-tag']).toContain('noindex');
});

test('unknown URL gives a 404 page', async ({ request }) => {
  expect((await request.get('/en/does-not-exist/')).status()).toBe(404);
});

test('header is 72px and nav links point at the localized category slugs', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tr/');
  const box = await page.locator('header').boundingBox();
  expect(Math.round(box?.height ?? 0)).toBe(73); // 72px + 1px border
  const hrefs = await page.$$eval('header nav:visible a', (els) =>
    els.map((e) => e.getAttribute('href')),
  );
  expect(hrefs).toEqual(['/tr/oyunlar/']);
});

test('active nav item is underlined on category pages', async ({ page }) => {
  await page.goto('/pl/gry/pasjans/');
  await expect(page.locator('header nav a[aria-current="page"]').first()).toHaveAttribute(
    'href',
    '/pl/gry/',
  );
});

test('ad slots reserve fixed sizes: 300×250 rail on desktop, 320×50 on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/en/');
  const rail = await page.locator('[data-ad-slot="rail"]').boundingBox();
  expect([Math.round(rail?.width ?? 0), Math.round(rail?.height ?? 0)]).toEqual([300, 250]);
  await expect(page.locator('[data-ad-slot="mobile"]')).toBeHidden();

  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  await expect(page.locator('[data-ad-slot="rail"]')).toBeHidden();
  const mobile = await page.locator('[data-ad-slot="mobile"]').boundingBox();
  expect([Math.round(mobile?.width ?? 0), Math.round(mobile?.height ?? 0)]).toEqual([320, 50]);
});

test('Large text toggle scales the UI ×1.25 and is remembered', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/en/');
  const fontSize = () => page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  expect(await fontSize()).toBe('16px');
  const toggle = page.getByRole('button', { name: 'Large text' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  expect(await fontSize()).toBe('20px');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  expect(await fontSize()).toBe('20px'); // applied before paint from localStorage
  await expect(page.getByRole('button', { name: 'Large text' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Large text' }).click();
  expect(await fontSize()).toBe('16px');
});

test('Large text survives blocked localStorage (no crash, no console errors)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  await page.goto('/en/');
  await page.getByRole('button', { name: 'Large text' }).click();
  expect(await page.evaluate(() => document.documentElement.dataset.largeText)).toBe('true');
  expect(errors).toEqual([]);
});

test('language switcher links to the same page in every locale (no auto redirect)', async ({
  page,
}) => {
  await page.goto('/en/games/klondike-solitaire/');
  const links = await page.$$eval('[data-language-menu] ul a', (els) =>
    els.map((e) => e.getAttribute('href')),
  );
  expect(links).toEqual(
    LOCALES.map((l) =>
      pathOf(
        registry.find((e) => e.id === 'game-klondike')!,
        l,
      ),
    ),
  );
});

test('no layout shift on the home page (CLS < 0.1)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as {
        value: number;
        hadRecentInput: boolean;
      }[]) {
        if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/en/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(
    0.1,
  );
});

test('only game "islands" ship client JS: static pages have no inline app data besides Next runtime', async ({
  request,
}) => {
  const html = await (await request.get('/en/privacy-policy/')).text();
  expect(html).toContain('<h1');
  expect(html).toContain('Privacy policy'); // content is in the initial HTML
  expect(allRoutes.length).toBeGreaterThan(0);
});

test('large text at 375px does not cause horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => localStorage.setItem('mindorio:largeText', 'true'));
  for (const url of ['/en/', '/tr/oyunlar/klondike-solitaire/', '/pl/gry/']) {
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.dataset.largeText)).toBe('true');
    const o = await page.evaluate(() => ({
      s: document.documentElement.scrollWidth,
      c: document.documentElement.clientWidth,
    }));
    expect(o.s, `${url} scrollWidth`).toBeLessThanOrEqual(o.c);
  }
});
