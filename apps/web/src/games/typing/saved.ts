import { storageGetJSON, storageSetJSON, type Locale } from '@mindorio/core';
import { LESSON_LAYOUTS, type LessonLayout } from '@mindorio/engine-typing';

/** What the typing pages remember on this device. Broken values in the storage are ignored. */
const BEST_KEY = 'typing-best';
const DONE_KEY = 'typing-lessons';
const KEYBOARD_KEY = 'typing-keyboard';
const LAYOUT_KEY = 'typing-layout';

/** The best WPM of every language and duration, for example { "tr-60": 41 }. */
function readBests(): Record<string, unknown> {
  const saved = storageGetJSON<unknown>(BEST_KEY, {});
  return typeof saved === 'object' && saved !== null ? { ...saved } : {};
}

export function readBest(language: Locale, seconds: number): number {
  const best = readBests()[`${language}-${seconds}`];
  return typeof best === 'number' ? best : 0;
}

export function saveBest(language: Locale, seconds: number, wpm: number): void {
  storageSetJSON(BEST_KEY, { ...readBests(), [`${language}-${seconds}`]: wpm });
}

/** The names of all finished lesson exercises, for example "tr-q-home-0". */
export function readDoneExercises(): string[] {
  const saved = storageGetJSON<unknown>(DONE_KEY, []);
  return Array.isArray(saved) ? saved.filter((name) => typeof name === 'string') : [];
}

export const saveDoneExercises = (names: readonly string[]): boolean =>
  storageSetJSON(DONE_KEY, names);

export const readKeyboardShown = (): boolean =>
  storageGetJSON<unknown>(KEYBOARD_KEY, true) !== false;

export const saveKeyboardShown = (isShown: boolean): boolean =>
  storageSetJSON(KEYBOARD_KEY, isShown);

export function readTurkishLayout(): LessonLayout {
  const saved = storageGetJSON<unknown>(LAYOUT_KEY, null);
  return LESSON_LAYOUTS.find((layout) => layout === saved) ?? 'tr-q';
}

export const saveTurkishLayout = (layout: LessonLayout): boolean =>
  storageSetJSON(LAYOUT_KEY, layout);
