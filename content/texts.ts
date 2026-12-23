import type { Locale } from '@mindorio/core';
import en from './texts/en.json';
import it from './texts/it.json';
import pl from './texts/pl.json';
import ptBr from './texts/pt-br.json';
import tr from './texts/tr.json';
import { fillIn } from './owner';
import type { PageText, TextBundle } from './types';

export const textBundles: Record<Locale, TextBundle> = {
  en: en as unknown as TextBundle,
  tr: tr as unknown as TextBundle,
  it: it as unknown as TextBundle,
  pl: pl as unknown as TextBundle,
  'pt-br': ptBr as unknown as TextBundle,
};

/** The same text with the owner, the email address and the date in it. */
function withFacts(text: PageText, locale: Locale): PageText {
  return {
    ...text,
    lead: fillIn(text.lead, locale),
    sections: text.sections.map((section) => ({
      ...section,
      paragraphs: section.paragraphs.map((paragraph) => fillIn(paragraph, locale)),
    })),
  };
}

/** The text of a page. There is no English fallback: the validator asks for a text in every language. */
export function getText(locale: Locale, id: string): PageText {
  const text = textBundles[locale][id];
  if (!text) throw new Error(`No ${locale} text for page "${id}"`);
  return withFacts(text, locale);
}
