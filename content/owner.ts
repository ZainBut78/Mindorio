import type { Locale } from '@mindorio/core';

/** Who runs the site. The only place in the code with these facts. */
export const OWNER = '360 Business Consultants, Pakistan';
export const CONTACT_EMAIL = 'hello@mindorio.com';

/** Change this date when the text of a legal page changes. */
export const LEGAL_CHANGED_ON = '2026-12-24';

/** Fills the places that the texts leave open: {owner}, {email} and {date}. */
export function fillIn(text: string, locale: Locale): string {
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });
  return text
    .replaceAll('{owner}', OWNER)
    .replaceAll('{email}', CONTACT_EMAIL)
    .replaceAll('{date}', date.format(new Date(LEGAL_CHANGED_ON)));
}
