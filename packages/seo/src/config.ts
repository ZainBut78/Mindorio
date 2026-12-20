import type { Locale } from '@mindorio/core';

export const DEFAULT_SITE_URL = 'https://mindorio.com';
export const SITE_NAME = 'Mindorio';

/** hreflang value per locale (BCP 47 casing). */
export const HREFLANG: Record<Locale, string> = {
  en: 'en',
  tr: 'tr',
  it: 'it',
  pl: 'pl',
  'pt-br': 'pt-BR',
};

/** Open Graph locale per site locale. */
export const OG_LOCALE: Record<Locale, string> = {
  en: 'en_US',
  tr: 'tr_TR',
  it: 'it_IT',
  pl: 'pl_PL',
  'pt-br': 'pt_BR',
};

export const DEFAULT_OG_IMAGE = {
  path: '/og-default.png',
  width: 1200,
  height: 630,
  alt: 'Mindorio – classic mind games',
} as const;

/** Strip trailing slashes so paths can be appended safely. */
export function normalizeSiteUrl(url: string | undefined): string {
  const raw = (url ?? '').trim();
  return (raw === '' ? DEFAULT_SITE_URL : raw).replace(/\/+$/, '');
}

/** Indexing is OFF unless NEXT_PUBLIC_INDEXING is exactly "true". */
export function isIndexingEnabled(value: string | undefined): boolean {
  return value === 'true';
}

export function absoluteUrl(siteUrl: string, path: string): string {
  return `${normalizeSiteUrl(siteUrl)}${path.startsWith('/') ? path : `/${path}`}`;
}
