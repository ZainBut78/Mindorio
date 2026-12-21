'use client';

import { useSyncExternalStore } from 'react';

/** Subscribes to a `data-*` attribute on <html> (the single source of truth for UI prefs). */
export function useHtmlDataset(name: string, fallback: string): string {
  return useSyncExternalStore(
    (onChange) => {
      const observer = new MutationObserver(onChange);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: [`data-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`],
      });
      return () => observer.disconnect();
    },
    () => document.documentElement.dataset[name] ?? fallback,
    () => fallback,
  );
}
