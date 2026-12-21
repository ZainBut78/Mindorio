'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { STORAGE_PREFIX, STREAK_KEY, currentStreak } from '@mindorio/core';

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent): void => {
    if (e.key === null || e.key === `${STORAGE_PREFIX}${STREAK_KEY}`) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

/**
 * Real streak, read from this device (core/streak). Server HTML and the first client render show the
 * "start" state (0); the stored value appears right after hydration. Never a made-up number.
 */
export function StreakCounter() {
  const t = useTranslations('home');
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
      {days > 0 ? t('streakDays', { days }) : t('streakZero')}
    </div>
  );
}
