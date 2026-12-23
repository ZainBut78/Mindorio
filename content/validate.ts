import type { Locale } from '@mindorio/core';
import { isEngineId, LOCALES } from '@mindorio/core';
import { routePath } from './registry';
import type { RouteEntry, RouteType, TextBundle } from './types';

export const TITLE_LENGTH = { min: 10, max: 60 } as const;
export const DESCRIPTION_LENGTH = { min: 120, max: 155 } as const;

/** Category slugs are fixed by the product brief. */
export const HUB_SLUGS: Record<string, Record<Locale, string>> = {
  'hub-games': { en: 'games', tr: 'oyunlar', it: 'giochi', pl: 'gry', 'pt-br': 'jogos' },
  'hub-quiz': {
    en: 'quiz',
    tr: 'bilmeceler',
    it: 'indovinelli',
    pl: 'zagadki',
    'pt-br': 'charadas',
  },
  'hub-brain': {
    en: 'brain-test',
    tr: 'zeka-testi',
    it: 'test-qi',
    pl: 'test-iq',
    'pt-br': 'teste-de-qi',
  },
};

const TYPES: readonly RouteType[] = ['home', 'hub', 'game', 'quiz', 'brain', 'legal'];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;

/** A page missing some locales must name a fallback that exists in every locale. */
function fallbackProblems(entry: RouteEntry, entries: RouteEntry[]): string[] {
  const missing = LOCALES.filter((locale) => !entry.locales?.[locale]);
  if (missing.length === 0) {
    return entry.fallback ? [`${entry.id}: fallback is only for pages missing a locale`] : [];
  }
  const fallback = entries.find((e) => e.id === entry.fallback);
  if (!fallback) return [`${entry.id}: missing ${missing.join(', ')} needs a "fallback" page`];
  const gaps = LOCALES.filter((locale) => !fallback.locales?.[locale]);
  if (gaps.length > 0)
    return [
      `${entry.id}: fallback "${fallback.id}" must exist in every locale (missing ${gaps.join(', ')})`,
    ];
  return [];
}

/** A visible page cannot hang below a hidden one, or send visitors to it. */
function hiddenPageProblems(entry: RouteEntry, entries: RouteEntry[]): string[] {
  if (entry.ready === false) return [];
  return entries
    .filter((e) => e.ready === false && (e.id === entry.parent || e.id === entry.fallback))
    .map((hidden) => `${entry.id}: needs "${hidden.id}", which is not ready`);
}

/** Returns a list of human-readable problems. Empty list = registry is valid. */
export function validateRegistry(
  entries: RouteEntry[],
  texts?: Record<Locale, TextBundle>,
): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const seen = {
    path: new Map<string, string>(),
    title: new Map<string, string>(),
    description: new Map<string, string>(),
    h1: new Map<string, string>(),
  };

  const unique = (kind: keyof typeof seen, locale: Locale, value: string, id: string): void => {
    const key = `${locale}\u0000${value.trim().toLowerCase()}`;
    const other = seen[kind].get(key);
    if (other !== undefined) {
      errors.push(`[${locale}] duplicate ${kind} between "${other}" and "${id}": ${value}`);
    } else {
      seen[kind].set(key, id);
    }
  };

  const homes = entries.filter((e) => e.type === 'home');
  if (homes.length !== 1) errors.push(`expected exactly 1 home route, found ${homes.length}`);

  for (const entry of entries) {
    const { id } = entry;
    if (!id || ids.has(id)) errors.push(`duplicate or empty route id: "${id}"`);
    ids.add(id);
    if (!TYPES.includes(entry.type)) errors.push(`${id}: unknown type "${entry.type}"`);
    if (entry.type !== 'home' && !entry.parent) errors.push(`${id}: missing parent`);

    // Engine binding: game / quiz / brain pages must say which engine (and config) they run.
    const needsEngine = entry.type === 'game' || entry.type === 'quiz' || entry.type === 'brain';
    if (needsEngine && !entry.engine)
      errors.push(`${id}: type "${entry.type}" needs an "engine" { id, config }`);
    if (!needsEngine && entry.engine)
      errors.push(`${id}: only game/quiz/brain pages may have an "engine"`);
    if (entry.engine) {
      if (!isEngineId(entry.engine.id))
        errors.push(`${id}: unknown engine id "${String(entry.engine.id)}"`);
      const cfg: unknown = entry.engine.config;
      if (typeof cfg !== 'object' || cfg === null || Array.isArray(cfg)) {
        errors.push(`${id}: engine.config must be a JSON object`);
      }
    }
    if (entry.parent && !entries.some((e) => e.id === entry.parent)) {
      errors.push(`${id}: parent "${entry.parent}" does not exist`);
    }

    if (!LOCALES.some((locale) => entry.locales?.[locale])) errors.push(`${id}: has no locale`);
    errors.push(...fallbackProblems(entry, entries), ...hiddenPageProblems(entry, entries));

    for (const locale of LOCALES) {
      const lr = entry.locales?.[locale];
      if (!lr) {
        if (entry.alternates?.[locale] !== undefined)
          errors.push(`${id}: alternates.${locale} given, but the page has no ${locale} page`);
        continue;
      }
      for (const field of ['title', 'description', 'h1'] as const) {
        if (typeof lr[field] !== 'string' || lr[field].trim() === '') {
          errors.push(`${id} [${locale}]: empty ${field}`);
        }
      }
      if (typeof lr.slug !== 'string') {
        errors.push(`${id} [${locale}]: slug must be a string`);
        continue;
      }
      if (entry.type === 'home') {
        if (lr.slug !== '') errors.push(`${id} [${locale}]: home slug must be empty`);
      } else if (!SLUG_RE.test(lr.slug)) {
        errors.push(`${id} [${locale}]: invalid slug "${lr.slug}"`);
      }
      if (lr.title && (lr.title.length < TITLE_LENGTH.min || lr.title.length > TITLE_LENGTH.max)) {
        errors.push(
          `${id} [${locale}]: title length ${lr.title.length} outside ${TITLE_LENGTH.min}-${TITLE_LENGTH.max}`,
        );
      }
      if (
        lr.description &&
        (lr.description.length < DESCRIPTION_LENGTH.min ||
          lr.description.length > DESCRIPTION_LENGTH.max)
      ) {
        errors.push(
          `${id} [${locale}]: description length ${lr.description.length} outside ${DESCRIPTION_LENGTH.min}-${DESCRIPTION_LENGTH.max}`,
        );
      }

      const path = routePath(locale, lr.slug);
      unique('path', locale, path, id);
      if (lr.title) unique('title', locale, lr.title, id);
      if (lr.description) unique('description', locale, lr.description, id);
      if (lr.h1) unique('h1', locale, lr.h1, id);

      // Hreflang / alternates: every locale present and pointing at the real URL of that locale.
      const alt = entry.alternates?.[locale];
      if (alt === undefined)
        errors.push(`${id}: alternates missing "${locale}" (hreflang would be incomplete)`);
      else if (alt !== path)
        errors.push(`${id}: alternates.${locale} is "${alt}", expected "${path}"`);

      if (HUB_SLUGS[id] && lr.slug !== HUB_SLUGS[id]?.[locale]) {
        errors.push(
          `${id} [${locale}]: hub slug must be "${HUB_SLUGS[id]?.[locale]}", got "${lr.slug}"`,
        );
      }
      if (entry.parent) {
        const parent = entries.find((e) => e.id === entry.parent);
        const parentSlug = parent?.locales?.[locale]?.slug;
        if (
          parent &&
          parent.type === 'hub' &&
          parentSlug &&
          !lr.slug.startsWith(`${parentSlug}/`)
        ) {
          errors.push(`${id} [${locale}]: slug "${lr.slug}" must live under hub "${parentSlug}/"`);
        }
      }
    }

    const extra = Object.keys(entry.alternates ?? {}).filter(
      (k) => !(LOCALES as readonly string[]).includes(k),
    );
    if (extra.length > 0) errors.push(`${id}: alternates has unknown locales: ${extra.join(', ')}`);

    if (texts && entry.ready !== false) {
      for (const locale of LOCALES)
        if (entry.locales?.[locale] && !texts[locale][id])
          errors.push(`${id}: no body text in content/texts/${locale}.json`);
    }
  }

  for (const hubId of Object.keys(HUB_SLUGS)) {
    const hub = entries.find((e) => e.id === hubId);
    if (!hub) errors.push(`missing category hub "${hubId}"`);
    else if (hub.type !== 'hub') errors.push(`${hubId} must have type "hub"`);
  }
  return errors;
}
