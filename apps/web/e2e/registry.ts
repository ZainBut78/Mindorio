import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const LOCALES = ['en', 'tr', 'it', 'pl', 'pt-br'] as const;
export type Locale = (typeof LOCALES)[number];

export const HREFLANG: Record<Locale, string> = {
  en: 'en',
  tr: 'tr',
  it: 'it',
  pl: 'pl',
  'pt-br': 'pt-BR',
};

export interface Entry {
  id: string;
  type: 'home' | 'hub' | 'game' | 'quiz' | 'brain' | 'legal';
  parent?: string;
  engine?: { id: string };
  locales: Partial<
    Record<Locale, { slug: string; title: string; description: string; h1: string }>
  >;
  alternates: Partial<Record<Locale, string>>;
}

const here = path.dirname(fileURLToPath(import.meta.url));

/** The route registry is the single source of truth for what must exist in out/. */
export const registry: Entry[] = JSON.parse(
  readFileSync(path.resolve(here, '../../../content/routes.json'), 'utf8'),
) as Entry[];

export const SITE = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') ?? 'https://mindorio.com';
export const INDEXING = process.env.NEXT_PUBLIC_INDEXING === 'true';

export const pathOf = (e: Entry, l: Locale): string => {
  const url = e.alternates[l];
  if (!url) throw new Error(`${e.id} has no ${l} page`);
  return url;
};

export const allRoutes = registry.flatMap((entry) =>
  LOCALES.filter((locale) => entry.locales[locale]).map((locale) => ({ entry, locale })),
);
