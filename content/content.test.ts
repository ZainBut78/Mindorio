import { describe, expect, it } from 'vitest';
import { LOCALES } from '@mindorio/core';
import {
  allStaticParams,
  ancestry,
  findEntry,
  getEntryById,
  getSiteStats,
  getText,
  registry,
  textBundles,
  validateRegistry,
} from './index';
import type { RouteEntry } from './index';

const clone = (): RouteEntry[] => structuredClone(registry);

describe('route registry', () => {
  it('is valid', () => {
    expect(validateRegistry(registry, textBundles.en)).toEqual([]);
  });

  it('generates one static param set per locale × entry', () => {
    expect(allStaticParams()).toHaveLength(registry.length * LOCALES.length);
  });

  it('resolves localized slugs and breadcrumbs', () => {
    const entry = findEntry('tr', ['oyunlar', 'klondike-solitaire']);
    expect(entry?.id).toBe('game-klondike');
    expect(ancestry(entry as RouteEntry).map((e) => e.id)).toEqual([
      'home',
      'hub-games',
      'game-klondike',
    ]);
    expect(findEntry('en', [])?.type).toBe('home');
    expect(findEntry('en', ['oyunlar'])).toBeUndefined();
  });

  it('falls back to English text and flags TODO-translate', () => {
    expect(getText('en', 'home').todoTranslate).toBe(false);
    expect(getText('pl', 'home').todoTranslate).toBe(true);
  });
});

describe('registry validator (build must fail on these)', () => {
  it('rejects duplicate titles in one locale', () => {
    const r = clone();
    r[2]!.locales.en.title = r[1]!.locales.en.title;
    expect(validateRegistry(r).join('\n')).toMatch(/duplicate title/);
  });

  it('rejects duplicate descriptions in one locale', () => {
    const r = clone();
    r[2]!.locales.pl.description = r[1]!.locales.pl.description;
    expect(validateRegistry(r).join('\n')).toMatch(/duplicate description/);
  });

  it('rejects a missing hreflang alternate', () => {
    const r = clone();
    const alt = r[1]!.alternates as Partial<Record<string, string>>;
    delete alt['it'];
    expect(validateRegistry(r).join('\n')).toMatch(/alternates missing "it"/);
  });

  it('rejects an alternate that does not match the real URL', () => {
    const r = clone();
    r[1]!.alternates['tr'] = '/tr/yanlis/';
    expect(validateRegistry(r).join('\n')).toMatch(/alternates\.tr/);
  });

  it('rejects wrong category slugs and missing locales', () => {
    const r = clone();
    r[1]!.locales['pt-br'].slug = 'games';
    expect(validateRegistry(r).join('\n')).toMatch(/hub slug must be "jogos"/);
    const r2 = clone();
    delete (r2[1]!.locales as Partial<Record<string, unknown>>)['tr'];
    expect(validateRegistry(r2).join('\n')).toMatch(/missing locale "tr"/);
  });

  it('requires an engine binding on game/quiz/brain pages and rejects bad ones', () => {
    const r = clone();
    delete r.find((e) => e.id === 'game-klondike')!.engine;
    expect(validateRegistry(r).join('\n')).toMatch(/needs an "engine"/);
    const r2 = clone();
    r2.find((e) => e.id === 'quiz-riddles')!.engine = { id: 'nope' as never, config: {} };
    expect(validateRegistry(r2).join('\n')).toMatch(/unknown engine id/);
    const r3 = clone();
    r3.find((e) => e.id === 'legal-about')!.engine = { id: 'quiz', config: {} };
    expect(validateRegistry(r3).join('\n')).toMatch(/only game\/quiz\/brain/);
  });

  it('derives site counts from the registry', () => {
    const games = registry.filter((e) => e.type === 'game').length;
    expect(getSiteStats()).toEqual({ games, riddleLevels: 0 });
    const r = clone();
    r.find((e) => e.id === 'quiz-riddles')!.engine = { id: 'quiz', config: { levels: 200 } };
    expect(getSiteStats(r).riddleLevels).toBe(200);
  });

  it('seeds all required page kinds', () => {
    for (const id of [
      'home',
      'hub-games',
      'hub-quiz',
      'hub-brain',
      'game-klondike',
      'quiz-riddles',
      'brain-quick',
    ]) {
      expect(getEntryById(id)).toBeDefined();
    }
    for (const id of ['privacy', 'cookies', 'terms', 'about', 'contact', 'licenses']) {
      expect(getEntryById(`legal-${id}`)?.type).toBe('legal');
    }
  });
});
