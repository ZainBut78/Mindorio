'use client';

import { useSyncExternalStore } from 'react';
import { currentStreak, STORAGE_PREFIX, STREAK_KEY, type Locale } from '@mindorio/core';

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent): void => {
    if (e.key === null || e.key === `${STORAGE_PREFIX}${STREAK_KEY}`) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

/** "5 days" in every language. The browser knows these words, so no translation code is loaded. */
function daysText(days: number, locale: Locale): string {
  const options = { style: 'unit', unit: 'day', unitDisplay: 'long' } as const;
  return new Intl.NumberFormat(locale, options).format(days);
}

/**
 * Real streak, read from this device (core/streak). Server HTML and the first client render show the
 * "start" state (0); the stored value appears right after hydration. Never a made-up number.
 */
export function StreakCounter({ locale, startText }: { locale: Locale; startText: string }) {
  const days = useSyncExternalStore(
    subscribe,
    () => currentStreak(),
    () => 0,
  );
  return (
    <div
      className="font-serif text-[2.125rem] font-bold leading-tight text-gold-light"
      data-streak={days}
    >
      {days > 0 ? daysText(days, locale) : startText}
    </div>
  );
}
