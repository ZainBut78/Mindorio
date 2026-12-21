'use client';

import { useSyncExternalStore } from 'react';
import { storageSetJSON } from '@mindorio/core';
import { cn } from './cn';

import { LARGE_TEXT_KEY } from './prefs';

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-large-text'],
  });
  return () => observer.disconnect();
}

const getSnapshot = (): boolean => document.documentElement.dataset.largeText === 'true';
const getServerSnapshot = (): boolean => false;

/** Scales the whole UI ×1.25 (html font-size) and remembers the choice in localStorage. */
export function LargeTextToggle({
  label,
  shortLabel,
  className,
}: {
  label: string;
  shortLabel: string;
  className?: string;
}) {
  const on = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = (): void => {
    const next = !on;
    document.documentElement.dataset.largeText = String(next);
    storageSetJSON(LARGE_TEXT_KEY, next);
  };

  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={toggle}
      className={cn(
        'inline-flex min-h-[2.75rem] min-w-[2.75rem] items-center justify-center rounded-md border px-3',
        'text-sm font-semibold tracking-[0.04em] transition-colors box-border',
        on
          ? 'border-gold bg-wood text-gold-light'
          : 'border-border-strong bg-surface text-text hover:border-gold',
        className,
      )}
    >
      <span className="sr-only sm:not-sr-only">{label}</span>
      <span className="sm:hidden" aria-hidden="true">
        {shortLabel}
      </span>
    </button>
  );
}
