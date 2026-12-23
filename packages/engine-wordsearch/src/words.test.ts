import { describe, expect, it } from 'vitest';
import { LOCALES } from '@mindorio/core';
import { ALPHABETS, toCapitals } from './alphabet';
import { blockedWords } from './blockedWords';
import { THEMES } from './types';
import { needsNativeReview, wordLists } from './words';

const reversed = (word: string): string => [...word].reverse().join('');

describe.each(LOCALES)('word lists: %s', (language) => {
  it('has exactly our 10 themes', () => {
    expect(Object.keys(wordLists(language)).sort()).toEqual([...THEMES].sort());
  });

  it.each(THEMES)('%s: 40 different words of 3 to 10 letters of the alphabet', (theme) => {
    const words = wordLists(language)[theme].map((word) => toCapitals(word, language));
    expect(words).toHaveLength(40);
    expect(new Set(words).size).toBe(40);
    for (const word of words) {
      expect(word.length, word).toBeGreaterThanOrEqual(3);
      expect(word.length, word).toBeLessThanOrEqual(10);
      for (const letter of word) expect(ALPHABETS[language], word).toContain(letter);
      // A word like "kayak" reads the same backwards, so it would be in the grid twice.
      expect(word, word).not.toBe(reversed(word));
    }
  });

  it('has no blocked word, and the block list has only letters that are in the grid', () => {
    const blocked = blockedWords(language);
    expect(new Set(blocked).size).toBe(blocked.length);
    expect(blocked.some((word) => word.length === 3)).toBe(true);
    for (const word of blocked)
      for (const letter of word) expect(ALPHABETS[language], word).toContain(letter);
    const words = THEMES.flatMap((theme) => wordLists(language)[theme]);
    for (const word of words) expect(blocked).not.toContain(toCapitals(word, language));
  });

  it('is marked for native review, except English', () => {
    expect(needsNativeReview(language)).toBe(language !== 'en');
  });
});

describe('capital letters', () => {
  it.each([
    ['tr', 'şimşek ırmak', 'ŞİMŞEK IRMAK'],
    ['pl', 'łąka żółw', 'ŁĄKA ŻÓŁW'],
    ['pt-br', 'maçã pão', 'MAÇÃ PÃO'],
    ['en', 'river', 'RIVER'],
  ] as const)('%s: %s becomes %s', (language, word, capitals) => {
    expect(toCapitals(word, language)).toBe(capitals);
  });
});
