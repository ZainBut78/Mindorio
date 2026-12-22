import { describe, expect, it } from 'vitest';
import { LOCALES } from '@mindorio/core';
import { getEntryById, registry } from '@mindorio/content';
import {
  breadcrumbJsonLd,
  buildHeadersFile,
  buildLocaleSitemap,
  buildMetadata,
  buildRobotsTxt,
  buildSitemapIndex,
  checkHreflang,
  isIndexingEnabled,
  serializeJsonLd,
  videoGameJsonLd,
} from './index';

const SITE = 'https://mindorio.com';
const klondike = getEntryById('game-klondike')!;

describe('buildMetadata', () => {
  it('sets a self-referencing canonical and complete hreflang with x-default → /en/', () => {
    const m = buildMetadata({ entry: klondike, locale: 'tr', siteUrl: SITE, indexing: true });
    expect(m.alternates.canonical).toBe(`${SITE}/tr/oyunlar/klondike-solitaire/`);
    expect(Object.keys(m.alternates.languages).sort()).toEqual(
      ['en', 'it', 'pl', 'pt-BR', 'tr', 'x-default'].sort(),
    );
    expect(m.alternates.languages['x-default']).toBe(`${SITE}/en/games/klondike-solitaire/`);
    expect(m.alternates.languages['pt-BR']).toBe(`${SITE}/pt-br/jogos/paciencia-klondike/`);
  });

  it('is noindex,nofollow unless indexing is on', () => {
    expect(
      buildMetadata({ entry: klondike, locale: 'en', siteUrl: SITE, indexing: false }).robots,
    ).toEqual({
      index: false,
      follow: false,
    });
    expect(
      buildMetadata({ entry: klondike, locale: 'en', siteUrl: SITE, indexing: true }).robots.index,
    ).toBe(true);
    expect(isIndexingEnabled(undefined)).toBe(false);
    expect(isIndexingEnabled('false')).toBe(false);
    expect(isIndexingEnabled('true')).toBe(true);
  });

  it('adds Open Graph and Twitter tags with the default share image', () => {
    const m = buildMetadata({ entry: klondike, locale: 'it', siteUrl: SITE, indexing: false });
    expect(m.openGraph.images[0]?.url).toBe(`${SITE}/og-default.png`);
    expect(m.openGraph.locale).toBe('it_IT');
    expect(m.twitter.card).toBe('summary_large_image');
  });
});

describe('sitemaps', () => {
  it('lists every page of the locale with all alternates', () => {
    const xml = buildLocaleSitemap('pl', registry, SITE, '2026-12-21');
    // Only pages that exist in pl are listed; partial pages list just their own locales.
    const plPages = registry.filter((entry) => entry.locales.pl);
    const altCount = plPages.reduce(
      (sum, entry) => sum + Object.keys(entry.locales).length + (entry.locales.en ? 1 : 0),
      0,
    );
    expect(xml.match(/<url>/g)).toHaveLength(plPages.length);
    expect(xml).toContain(`<loc>${SITE}/pl/gry/pasjans-klondike/</loc>`);
    expect(xml.match(/hreflang="x-default"/g)).toHaveLength(
      plPages.filter((entry) => entry.locales.en).length,
    );
    expect(xml.match(/rel="alternate"/g)).toHaveLength(altCount);
  });

  it('builds an index with one sitemap per locale and a robots.txt that points to it', () => {
    const index = buildSitemapIndex(SITE, '2026-12-21');
    for (const l of LOCALES) expect(index).toContain(`${SITE}/sitemap-${l}.xml`);
    expect(buildRobotsTxt(SITE)).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  it('checkHreflang reports nothing for the real registry and catches a broken one', () => {
    expect(checkHreflang(registry, SITE)).toEqual([]);
    const broken = structuredClone(registry);
    delete (broken[0]!.alternates as Partial<Record<string, string>>)['pl'];
    expect(checkHreflang(broken, SITE).length).toBeGreaterThan(0);
  });
});

describe('_headers and JSON-LD', () => {
  it('sends X-Robots-Tag only while indexing is off', () => {
    expect(buildHeadersFile(false)).toContain('X-Robots-Tag: noindex');
    expect(buildHeadersFile(true)).not.toContain('X-Robots-Tag');
  });

  it('serialises JSON-LD safely', () => {
    const out = serializeJsonLd(
      videoGameJsonLd({ name: '</script><b>', description: 'd', url: SITE, locale: 'en' }),
    );
    expect(out).not.toContain('</script>');
    expect(JSON.parse(out)['@type']).toBe('VideoGame');
    const crumbs = breadcrumbJsonLd([{ name: 'Home', url: SITE }]);
    expect((crumbs['itemListElement'] as unknown[]).length).toBe(1);
  });
});
