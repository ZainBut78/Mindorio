import type { Locale } from '@mindorio/core';
import { HREFLANG, SITE_NAME } from './config';

export type JsonLd = Record<string, unknown>;

const CONTEXT = 'https://schema.org';

/** Serialise for an inline <script type="application/ld+json">; escapes characters that could close the tag. */
export function serializeJsonLd(data: JsonLd | JsonLd[]): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function organizationJsonLd(siteUrl: string, logoUrl: string): JsonLd {
  return {
    '@context': CONTEXT,
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: SITE_NAME,
    url: siteUrl,
    logo: logoUrl,
  };
}

export function websiteJsonLd(siteUrl: string, locale: Locale, description: string): JsonLd {
  return {
    '@context': CONTEXT,
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: SITE_NAME,
    url: `${siteUrl}/${locale}/`,
    description,
    inLanguage: HREFLANG[locale],
    publisher: { '@id': `${siteUrl}/#organization` },
  };
}

export interface Crumb {
  name: string;
  /** Absolute URL. */
  url: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[]): JsonLd {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  };
}

export interface AppLdInput {
  name: string;
  description: string;
  url: string;
  locale: Locale;
}

const FREE_OFFER = { '@type': 'Offer', price: '0', priceCurrency: 'USD' } as const;

export function videoGameJsonLd(input: AppLdInput & { genre?: string[] }): JsonLd {
  return {
    '@context': CONTEXT,
    '@type': 'VideoGame',
    name: input.name,
    description: input.description,
    url: input.url,
    inLanguage: HREFLANG[input.locale],
    genre: input.genre ?? ['Puzzle', 'Card game'],
    gamePlatform: 'Web browser',
    applicationCategory: 'Game',
    playMode: 'SinglePlayer',
    operatingSystem: 'Any',
    offers: FREE_OFFER,
    publisher: { '@type': 'Organization', name: SITE_NAME },
  };
}

export function webApplicationJsonLd(input: AppLdInput): JsonLd {
  return {
    '@context': CONTEXT,
    '@type': 'WebApplication',
    name: input.name,
    description: input.description,
    url: input.url,
    inLanguage: HREFLANG[input.locale],
    applicationCategory: 'EntertainmentApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    offers: FREE_OFFER,
    publisher: { '@type': 'Organization', name: SITE_NAME },
  };
}
