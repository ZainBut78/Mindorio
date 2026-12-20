import type { Locale } from '@mindorio/core';
import { isIndexingEnabled, normalizeSiteUrl } from '@mindorio/seo';

/** Canonical origin (no trailing slash). Override with NEXT_PUBLIC_SITE_URL. */
export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

/** Indexing switch: NEXT_PUBLIC_INDEXING must be exactly "true", otherwise noindex,nofollow everywhere. */
export const INDEXING = isIndexingEnabled(process.env.NEXT_PUBLIC_INDEXING);

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  tr: 'Türkçe',
  it: 'Italiano',
  pl: 'Polski',
  'pt-br': 'Português (BR)',
};
