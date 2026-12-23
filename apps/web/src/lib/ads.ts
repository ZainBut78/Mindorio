import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import { ADS } from './site';

/** The word "Advertisement" for the ad boxes, or undefined when ads are off. No label, no box. */
export async function adLabelFor(locale: Locale): Promise<string | undefined> {
  if (!ADS) return undefined;
  const t = await getTranslations({ locale, namespace: 'common' });
  return t('advertisement');
}
