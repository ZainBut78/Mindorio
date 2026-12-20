import type { Locale } from '@mindorio/core';
import { DEFAULT_LOCALE, LOCALES } from '@mindorio/core';
import type { RouteEntry } from '@mindorio/content';
import { pathOf } from '@mindorio/content';
import { absoluteUrl, HREFLANG } from './config';

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const sitemapFileName = (locale: Locale): string => `sitemap-${locale}.xml`;

/** One sitemap per locale; every URL lists all hreflang alternates (+ x-default). */
export function buildLocaleSitemap(
  locale: Locale,
  entries: RouteEntry[],
  siteUrl: string,
  lastmod: string,
): string {
  const urls = entries.map((entry) => {
    const alts = LOCALES.map(
      (l) =>
        `    <xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${esc(absoluteUrl(siteUrl, pathOf(entry, l)))}"/>`,
    );
    alts.push(
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(absoluteUrl(siteUrl, pathOf(entry, DEFAULT_LOCALE)))}"/>`,
    );
    return [
      '  <url>',
      `    <loc>${esc(absoluteUrl(siteUrl, pathOf(entry, locale)))}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      ...alts,
      '  </url>',
    ].join('\n');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

export function buildSitemapIndex(siteUrl: string, lastmod: string): string {
  const items = LOCALES.map(
    (l) =>
      `  <sitemap>\n    <loc>${esc(absoluteUrl(siteUrl, `/${sitemapFileName(l)}`))}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </sitemap>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...items,
    '</sitemapindex>',
    '',
  ].join('\n');
}

export function buildRobotsTxt(siteUrl: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl(siteUrl, '/sitemap.xml')}\n`;
}

/**
 * Cloudflare Pages `_headers`. With indexing off every response carries X-Robots-Tag: noindex
 * (covers preview deployments and non-HTML files); with indexing on the header is omitted.
 */
export function buildHeadersFile(indexing: boolean): string {
  const lines = [
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
  ];
  if (!indexing) lines.push('  X-Robots-Tag: noindex, nofollow');
  lines.push(
    '',
    '/_next/static/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/fonts/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
  );
  return lines.join('\n');
}

export interface HreflangProblem {
  id: string;
  message: string;
}

/**
 * Build-time guard: every locale of every page must list the same complete alternate set
 * (reciprocity is guaranteed because all locales derive it from one registry entry).
 */
export function checkHreflang(entries: RouteEntry[], siteUrl: string): HreflangProblem[] {
  const problems: HreflangProblem[] = [];
  for (const entry of entries) {
    for (const locale of LOCALES) {
      if (!entry.locales[locale])
        problems.push({ id: entry.id, message: `missing locale ${locale}` });
      if (!entry.alternates[locale])
        problems.push({ id: entry.id, message: `missing alternate ${locale}` });
      else if (
        absoluteUrl(siteUrl, entry.alternates[locale]) !==
        absoluteUrl(siteUrl, pathOf(entry, locale))
      ) {
        problems.push({ id: entry.id, message: `alternate ${locale} does not match the page URL` });
      }
    }
  }
  return problems;
}
