import { recordActivity, STORAGE_PREFIX, STREAK_KEY } from '@mindorio/core';

/** Any finished game counts toward the daily streak, won or lost. */
export function countForStreak(): void {
  recordActivity();
  // Browsers send this event only to other tabs. The streak panel on this page needs it too.
  window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_PREFIX + STREAK_KEY }));
}
