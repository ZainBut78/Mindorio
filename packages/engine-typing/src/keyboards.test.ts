import { describe, expect, it } from 'vitest';
import { KEYBOARDS, LAYOUTS, pressFor } from './keyboards';
import { LESSON_IDS, LESSON_LAYOUTS, LESSONS } from './lessons';

const TURKISH_ALPHABET = 'abcçdefgğhıijklmnoöprsştuüvyz';

describe('keyboards', () => {
  it.each(LAYOUTS)('%s: every key has a letter with and without Shift', (layout) => {
    for (const { base, shift } of KEYBOARDS[layout].rows) {
      expect(shift).toHaveLength(base.length);
      expect(new Set(base).size).toBe(base.length);
    }
  });

  it.each([
    ['us', 'f', 'f', 'leftIndex', false],
    ['us', 'J', 'j', 'rightIndex', true],
    ['us', '?', '/', 'rightLittle', true],
    ['us', 'z', 'z', 'leftLittle', false],
    ['tr-q', 'ı', 'ı', 'rightMiddle', false],
    ['tr-q', 'I', 'ı', 'rightMiddle', true],
    ['tr-q', 'i', 'i', 'rightLittle', false],
    ['tr-q', 'İ', 'i', 'rightLittle', true],
    ['tr-f', 'a', 'a', 'leftIndex', false],
    ['tr-f', 'k', 'k', 'rightIndex', false],
    ['tr-f', 'İ', 'i', 'leftRing', true],
    ['it', 'è', 'è', 'rightLittle', false],
    ['it', 'é', 'è', 'rightLittle', true],
    ['us', ' ', ' ', 'thumb', false],
  ] as const)('%s: "%s" is on the key "%s"', (layout, letter, key, finger, shift) => {
    expect(pressFor(letter, layout)).toEqual({ key, finger, shift, altGr: false });
  });

  it('Polish letters need AltGr', () => {
    const press = { key: 'x', finger: 'leftRing', shift: false, altGr: true };
    expect(pressFor('ź', 'pl')).toEqual(press);
    expect(pressFor('Ź', 'pl')).toEqual({ ...press, shift: true });
  });

  it('Portuguese accents have their own key first', () => {
    expect(pressFor('ã', 'pt-br')).toMatchObject({ key: 'a', before: { key: '~', shift: false } });
    expect(pressFor('ê', 'pt-br')).toMatchObject({ key: 'e', before: { key: '~', shift: true } });
    expect(pressFor('É', 'pt-br')).toMatchObject({ shift: true, before: { key: '´' } });
  });

  it('knows when a letter is not on the keyboard', () => {
    expect(pressFor('ß', 'us')).toBeUndefined();
  });
});

describe.each(LESSON_LAYOUTS)('lessons: %s', (layout) => {
  const [, top, home, bottom] = KEYBOARDS[layout].rows;
  const ALLOWED = {
    home: home.base,
    top: home.base + top.base,
    bottom: home.base + bottom.base,
  };

  it('4 lessons with 5 different short exercises', () => {
    expect(Object.keys(LESSONS[layout])).toEqual([...LESSON_IDS]);
    for (const lesson of LESSON_IDS) {
      const exercises = LESSONS[layout][lesson];
      expect(new Set(exercises).size).toBe(5);
      for (const text of exercises) {
        expect(text.length, text).toBeGreaterThanOrEqual(30);
        expect(text.length, text).toBeLessThanOrEqual(70);
      }
    }
  });

  it.each(['home', 'top', 'bottom'] as const)('%s uses only its own rows, and all of it', (id) => {
    const letters = LESSONS[layout][id].join('').replaceAll(' ', '');
    for (const letter of letters) expect(ALLOWED[id], letter).toContain(letter);
    const newRow = { home, top, bottom }[id].base;
    for (const letter of newRow)
      if (TURKISH_ALPHABET.includes(letter)) expect(letters).toContain(letter);
  });

  it('the last lesson has the whole alphabet, and capitals', () => {
    const text = LESSONS[layout].all.join('');
    for (const letter of TURKISH_ALPHABET) expect(text, letter).toContain(letter);
    for (const letter of 'Iİ') expect(text).toContain(letter);
    for (const letter of text) expect(pressFor(letter, layout), letter).toBeDefined();
  });
});
