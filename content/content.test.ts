import { describe, expect, it } from 'vitest';
import { LOCALES } from '@mindorio/core';
import {
  allPages,
  allStaticParams,
  ancestry,
  findEntry,
  getEntryById,
  getSiteStats,
  getText,
  hasLocale,
  hasPage,
  registry,
  textBundles,
  validateRegistry,
} from './index';
import type { PageText, RouteEntry } from './index';

/** All words of a page body: lead, sections and questions. */
function wordCount(text: PageText): number {
  const parts = [
    text.lead,
    ...text.sections.flatMap((section) => [section.h2, ...section.paragraphs]),
    ...(text.faq ?? []).flatMap((item) => [item.q, item.a]),
  ];
  return parts.join(' ').split(/\s+/).length;
}

const clone = (): RouteEntry[] => structuredClone(allPages);

describe('route registry', () => {
  it('is valid', () => {
    expect(validateRegistry(allPages, textBundles)).toEqual([]);
  });

  it('generates one static param set per page that exists in a locale', () => {
    const pages = registry.reduce((sum, e) => sum + Object.keys(e.locales).length, 0);
    expect(allStaticParams()).toHaveLength(pages);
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

  it('has no English fallback: a missing text is an error', () => {
    expect(getText('pl', 'home').lead).toContain('pasjanse');
    expect(() => getText('pl', 'game-sudoku-evil')).toThrow(/No pl text/);
    const texts = { ...textBundles, tr: {} };
    expect(validateRegistry(allPages, texts)).toContain(
      'home: no body text in content/texts/tr.json',
    );
  });
});

describe('registry validator (build must fail on these)', () => {
  it('rejects duplicate titles in one locale', () => {
    const r = clone();
    r[2]!.locales.en!.title = r[1]!.locales.en!.title;
    expect(validateRegistry(r).join('\n')).toMatch(/duplicate title/);
  });

  it('rejects duplicate descriptions in one locale', () => {
    const r = clone();
    r[2]!.locales.pl!.description = r[1]!.locales.pl!.description;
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
    r[1]!.locales['pt-br']!.slug = 'games';
    expect(validateRegistry(r).join('\n')).toMatch(/hub slug must be "jogos"/);
    const r2 = clone();
    delete (r2[1]!.locales as Partial<Record<string, unknown>>)['tr'];
    expect(validateRegistry(r2).join('\n')).toMatch(/needs a "fallback" page/);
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
    const games = registry.filter((e) => e.type === 'game' && hasLocale(e, 'tr')).length;
    expect(getSiteStats('tr')).toEqual({ games, riddleLevels: 0 });
    const r = clone();
    r.find((e) => e.id === 'quiz-riddles')!.engine = { id: 'quiz', config: { levels: 200 } };
    expect(getSiteStats('tr', r).riddleLevels).toBe(200);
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
      expect(getEntryById(id, allPages)).toBeDefined();
    }
    for (const id of ['privacy', 'cookies', 'terms', 'about', 'contact', 'licenses']) {
      expect(getEntryById(`legal-${id}`)?.type).toBe('legal');
    }
  });
});

describe('pages that are not ready', () => {
  const HIDDEN = ['hub-quiz', 'hub-brain', 'quiz-riddles', 'brain-quick'];

  it('are not in the registry and get no page', () => {
    expect(allPages.filter((e) => e.ready === false).map((e) => e.id)).toEqual(
      expect.arrayContaining(HIDDEN),
    );
    for (const id of HIDDEN) expect(hasPage(id), id).toBe(false);
    expect(findEntry('en', ['quiz', 'riddles'])).toBeUndefined();
    expect(allStaticParams().map(({ slug }) => slug.join('/'))).not.toContain('quiz/riddles');
  });

  it('cannot be the parent or the fallback of a visible page', () => {
    const r = clone();
    delete r.find((e) => e.id === 'quiz-riddles')!.ready;
    expect(validateRegistry(r)).toEqual(['quiz-riddles: needs "hub-quiz", which is not ready']);
  });
});

describe('page bodies', () => {
  // Other pages may fall back to English (flagged todo). Sudoku pages must have their own text.
  it('every sudoku page has its own body in each locale where the page exists', () => {
    for (const entry of registry.filter((e) => e.id.startsWith('game-sudoku'))) {
      for (const locale of LOCALES) {
        if (!entry.locales[locale]) continue;
        expect(textBundles[locale][entry.id], `${entry.id} [${locale}]`).toBeDefined();
      }
    }
  });

  it.each(['game-klondike', 'game-spider', 'game-spider-2', 'game-spider-4'])(
    '%s has 300 to 500 words of its own text in every language it exists in',
    (id) => {
      const entry = getEntryById(id)!;
      for (const locale of LOCALES.filter((l) => hasLocale(entry, l))) {
        const text = textBundles[locale][id]!;
        const parts = [
          text.lead,
          ...text.sections.flatMap((section) => [section.h2, ...section.paragraphs]),
          ...(text.faq ?? []).flatMap((item) => [item.q, item.a]),
        ];
        const words = parts.join(' ').split(/\s+/).length;
        expect(words, locale).toBeGreaterThanOrEqual(300);
        expect(words, locale).toBeLessThanOrEqual(500);
      }
    },
  );

  it.each(['game-golf', 'game-scorpion', 'game-forty-thieves', 'game-eight-off', 'game-russian'])(
    '%s is English only, has 350 to 500 words and falls back to Klondike',
    (id) => {
      const entry = getEntryById(id)!;
      expect(LOCALES.filter((locale) => hasLocale(entry, locale))).toEqual(['en']);
      expect(entry.fallback).toBe('game-klondike');
      const words = wordCount(textBundles.en[id]!);
      expect(words).toBeGreaterThanOrEqual(350);
      expect(words).toBeLessThanOrEqual(500);
    },
  );

  it.each([
    ['game-wordsearch', [...LOCALES]],
    ['game-wordsearch-hard', ['en']],
    ['game-wordsearch-printable', ['en']],
    ['game-wordsearch-adults', ['en']],
    ['game-wordsearch-facil', ['pt-br']],
    ['game-wordsearch-dificil', ['pt-br']],
    ['game-typing', [...LOCALES]],
    ['game-typing-lessons', ['tr']],
  ] as const)('%s exists in %s, with 300 to 500 words of its own text', (id, locales) => {
    const entry = getEntryById(id)!;
    expect(LOCALES.filter((locale) => hasLocale(entry, locale))).toEqual(locales);
    for (const locale of locales) {
      const words = wordCount(textBundles[locale][id]!);
      expect(words, locale).toBeGreaterThanOrEqual(300);
      expect(words, locale).toBeLessThanOrEqual(500);
    }
  });

  const IMPORTANT = registry.filter((e) => ['sudoku', 'lines'].includes(e.engine?.id ?? ''));

  it.each(IMPORTANT.map((entry) => [entry.id, entry] as const))(
    '%s has 450 to 600 words and 3 to 5 questions in every language it exists in',
    (id, entry) => {
      for (const locale of LOCALES.filter((l) => hasLocale(entry, l))) {
        const text = textBundles[locale][id]!;
        expect(wordCount(text), locale).toBeGreaterThanOrEqual(450);
        expect(wordCount(text), locale).toBeLessThanOrEqual(600);
        expect(text.faq!.length, locale).toBeGreaterThanOrEqual(3);
        expect(text.faq!.length, locale).toBeLessThanOrEqual(5);
      }
    },
  );

  it.each(LOCALES)('%s: these pages never repeat a sentence of another page', (locale) => {
    const pageOf = new Map<string, string>();
    for (const [id, text] of Object.entries(textBundles[locale])) {
      const paragraphs = text.sections.flatMap((section) => section.paragraphs);
      const answers = (text.faq ?? []).flatMap((item) => [item.q, item.a]);
      const sentences = [text.lead, ...paragraphs, ...answers].join(' ').split(/(?<=[.?!]) /);
      for (const sentence of sentences.filter((s) => s.length > 20)) {
        const other = pageOf.get(sentence);
        const important = IMPORTANT.some((entry) => entry.id === id || entry.id === other);
        if (important && other !== undefined) expect(other, sentence).toBe(id);
        pageOf.set(sentence, id);
      }
    }
  });

  it('makes no health or IQ claims', () => {
    for (const locale of LOCALES)
      for (const { id } of registry)
        expect(JSON.stringify(textBundles[locale][id] ?? ''), id).not.toMatch(
          /\bIQ\b|dementia|alzheimer|bunama|demenza|demencja|demência/i,
        );
  });

  it('no two pages share the same lead text in one locale', () => {
    for (const locale of LOCALES) {
      const leads = Object.values(textBundles[locale]).map((text) => text.lead);
      expect(new Set(leads).size).toBe(leads.length);
    }
  });
});
