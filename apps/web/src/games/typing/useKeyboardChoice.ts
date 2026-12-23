import { useEffect, useState } from 'react';
import type { Locale } from '@mindorio/core';
import type { Layout, LessonLayout } from '@mindorio/engine-typing';
import {
  readKeyboardShown,
  readTurkishLayout,
  saveKeyboardShown,
  saveTurkishLayout,
} from './saved';

const LAYOUT_OF: Record<Exclude<Locale, 'tr'>, Layout> = {
  en: 'us',
  it: 'it',
  pl: 'pl',
  'pt-br': 'pt-br',
};

/** Which keyboard the picture shows, and whether it is shown. Both are remembered on this device. */
export function useKeyboardChoice(language: Locale) {
  const [isShown, setIsShown] = useState(true);
  const [turkishLayout, setTurkishLayout] = useState<LessonLayout>('tr-q');

  // The server cannot read the storage, so the saved choice comes after mount.
  useEffect(() => {
    setIsShown(readKeyboardShown());
    setTurkishLayout(readTurkishLayout());
  }, []);

  function toggle(): void {
    saveKeyboardShown(!isShown);
    setIsShown(!isShown);
  }

  function chooseTurkishLayout(layout: LessonLayout): void {
    saveTurkishLayout(layout);
    setTurkishLayout(layout);
  }

  const layout = language === 'tr' ? turkishLayout : LAYOUT_OF[language];
  return { isShown, layout, turkishLayout, toggle, chooseTurkishLayout };
}
