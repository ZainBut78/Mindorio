import type { Locale } from '@mindorio/core';
import { DEFAULT_LOCALE } from '@mindorio/core';
import en from './texts/en.json';
import it from './texts/it.json';
import pl from './texts/pl.json';
import ptBr from './texts/pt-br.json';
import tr from './texts/tr.json';
import type { PageText, TextBundle } from './types';

export const textBundles: Record<Locale, TextBundle> = {
  en: en as unknown as TextBundle,
  tr: tr as unknown as TextBundle,
  it: it as unknown as TextBundle,
  pl: pl as unknown as TextBundle,
  'pt-br': ptBr as unknown as TextBundle,
};

export interface ResolvedText {
  text: PageText;
  /** True when the locale has no translation yet and the English text is shown instead. */
  todoTranslate: boolean;
}

export function getText(locale: Locale, id: string): ResolvedText {
  const own = textBundles[locale][id];
  if (own) return { text: own, todoTranslate: false };
  const fallback = textBundles[DEFAULT_LOCALE][id];
  if (!fallback) throw new Error(`No body text for route "${id}"`);
  return { text: fallback, todoTranslate: locale !== DEFAULT_LOCALE };
}
