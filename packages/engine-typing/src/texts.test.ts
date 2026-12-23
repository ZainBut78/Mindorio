import { describe, expect, it } from 'vitest';
import { LOCALES, type Locale } from '@mindorio/core';
import { pressFor, type Layout } from './keyboards';
import { needsNativeReview, typingTexts } from './texts';

/** Every text must be typeable on these keyboards. */
const LAYOUTS_OF: Record<Locale, Layout[]> = {
  en: ['us'],
  tr: ['tr-q', 'tr-f'],
  it: ['it'],
  pl: ['pl'],
  'pt-br': ['pt-br'],
};

function expectTypeable(text: string, language: Locale): void {
  for (const layout of LAYOUTS_OF[language])
    for (const letter of text)
      expect(pressFor(letter, layout), `"${letter}" in "${text}"`).toBeDefined();
}

describe.each(LOCALES)('texts: %s', (language) => {
  const { texts, words } = typingTexts(language);

  it('30 different texts of 60 to 100 words', () => {
    expect(texts).toHaveLength(30);
    expect(new Set(texts).size).toBe(30);
    // No text may begin like another one either.
    expect(new Set(texts.map((text) => text.slice(0, 20))).size).toBe(30);
    for (const text of texts) {
      const count = text.split(' ').length;
      expect(count, text).toBeGreaterThanOrEqual(60);
      expect(count, text).toBeLessThanOrEqual(100);
    }
  });

  it('texts are clean sentences that the keyboard can write', () => {
    for (const text of texts) {
      expect(text).toBe(text.normalize('NFC'));
      expect(text).toMatch(/^\p{Lu}.*[.!?]$/u);
      expect(text).not.toMatch(/ {2}|\d|[ ][,.;:!?]/);
      expectTypeable(text, language);
    }
  });

  it('200 different common words in small letters', () => {
    expect(words).toHaveLength(200);
    expect(new Set(words).size).toBe(200);
    for (const word of words) {
      expect(word).toMatch(/^\p{Ll}{1,10}$/u);
      expect(word).toBe(word.normalize('NFC').toLocaleLowerCase(language));
      expectTypeable(word, language);
    }
  });

  it('is marked for native review, except English', () => {
    expect(needsNativeReview(language)).toBe(language !== 'en');
  });
});
