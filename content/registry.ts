import type { Locale } from '@mindorio/core';
import { DEFAULT_LOCALE, LOCALES } from '@mindorio/core';
import routesJson from './routes.json';
import type { LocaleRoute, RouteEntry } from './types';

/** Every page in routes.json, also the ones that are not ready. Only the validator needs these. */
export const allPages = routesJson as unknown as RouteEntry[];

/** The pages of the site. A page with "ready": false is left out, so nothing can build or link it. */
export const registry = allPages.filter((entry) => entry.ready !== false);

/** Absolute path of a page, always prefixed and with a trailing slash. */
export function routePath(locale: Locale, slug: string): string {
  return slug === '' ? `/${locale}/` : `/${locale}/${slug}/`;
}

export function hasLocale(entry: RouteEntry, locale: Locale): boolean {
  return entry.locales[locale] !== undefined;
}

/** The page's copy in one locale. Throws if the page does not exist in that locale. */
export function routeFor(entry: RouteEntry, locale: Locale): LocaleRoute {
  const route = entry.locales[locale];
  if (!route) throw new Error(`${entry.id} has no ${locale} page`);
  return route;
}

export function pathOf(entry: RouteEntry, locale: Locale): string {
  return routePath(locale, routeFor(entry, locale).slug);
}

/** Where the language switcher links: the same page, or the fallback page when this locale lacks it. */
export function switchPath(
  entry: RouteEntry,
  locale: Locale,
  entries: RouteEntry[] = registry,
): string {
  if (hasLocale(entry, locale)) return pathOf(entry, locale);
  const fallback = entry.fallback ? getEntryById(entry.fallback, entries) : undefined;
  if (!fallback) throw new Error(`${entry.id} has no ${locale} page and no fallback`);
  return pathOf(fallback, locale);
}

/** False for a page that is not ready. Ask this before linking to a page that may be hidden. */
export const hasPage = (id: string): boolean => getEntryById(id) !== undefined;

export function getEntryById(id: string, entries: RouteEntry[] = registry): RouteEntry | undefined {
  return entries.find((e) => e.id === id);
}

/** Resolve (locale, slug segments from the URL) to a registry entry. */
export function findEntry(
  locale: Locale,
  slugParts: readonly string[] | undefined,
  entries: RouteEntry[] = registry,
): RouteEntry | undefined {
  const slug = (slugParts ?? []).join('/');
  return entries.find((e) => e.locales[locale]?.slug === slug);
}

export function childrenOf(parentId: string, entries: RouteEntry[] = registry): RouteEntry[] {
  return entries.filter((e) => e.parent === parentId);
}

/** Home → … → entry. Includes the entry itself as the last item. */
export function ancestry(entry: RouteEntry, entries: RouteEntry[] = registry): RouteEntry[] {
  const chain: RouteEntry[] = [entry];
  let cur: RouteEntry | undefined = entry;
  const seen = new Set<string>([entry.id]);
  while (cur?.parent) {
    const parent: RouteEntry | undefined = getEntryById(cur.parent, entries);
    if (!parent || seen.has(parent.id)) break;
    seen.add(parent.id);
    chain.unshift(parent);
    cur = parent;
  }
  return chain;
}

export interface StaticParam {
  locale: Locale;
  slug: string[];
}

/** Drives generateStaticParams: one param set per (locale × registry entry). */
export function allStaticParams(entries: RouteEntry[] = registry): StaticParam[] {
  const out: StaticParam[] = [];
  for (const locale of LOCALES) {
    for (const entry of entries) {
      const route = entry.locales[locale];
      // A page that does not exist in this locale gets no static page.
      if (route) out.push({ locale, slug: route.slug === '' ? [] : route.slug.split('/') });
    }
  }
  return out;
}

export { DEFAULT_LOCALE };

export interface SiteStats {
  /** Number of game pages in this language. */
  games: number;
  /** Riddle levels: `engine.config.levels` of the riddles page (0 until the content exists). */
  riddleLevels: number;
}

/** Counts shown on the site. Derived from the registry — never hard-coded in components. */
export function getSiteStats(locale: Locale, entries: RouteEntry[] = registry): SiteStats {
  const levels = entries.find((e) => e.type === 'quiz')?.engine?.config['levels'];
  return {
    games: entries.filter((e) => e.type === 'game' && hasLocale(e, locale)).length,
    riddleLevels: typeof levels === 'number' && levels > 0 ? Math.floor(levels) : 0,
  };
}
