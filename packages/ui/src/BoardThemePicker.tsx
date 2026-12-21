'use client';

import { storageSetJSON } from '@mindorio/core';
import { cn } from './cn';
import {
  BOARD_THEME_KEY,
  BOARD_THEMES,
  DEFAULT_BOARD_THEME,
  isBoardTheme,
  type BoardTheme,
} from './prefs';
import { useHtmlDataset } from './useHtmlDataset';

const SWATCH: Record<BoardTheme, string> = { red: '#7a1420', green: '#1d5a3e', navy: '#14284f' };

/** Felt colour chooser (red default, green, navy). Remembered in localStorage, shared by every game. */
export function BoardThemePicker({
  label,
  names,
}: {
  label: string;
  /** Localised colour names, e.g. { red: 'Red', green: 'Green', navy: 'Navy' }. */
  names: Record<BoardTheme, string>;
}) {
  const raw = useHtmlDataset('boardTheme', DEFAULT_BOARD_THEME);
  const current: BoardTheme = isBoardTheme(raw) ? raw : DEFAULT_BOARD_THEME;

  const choose = (theme: BoardTheme): void => {
    if (theme === DEFAULT_BOARD_THEME) delete document.documentElement.dataset.boardTheme;
    else document.documentElement.dataset.boardTheme = theme;
    storageSetJSON(BOARD_THEME_KEY, theme);
  };

  return (
    <div role="radiogroup" aria-label={label} className="flex items-center">
      {BOARD_THEMES.map((theme) => (
        <button
          key={theme}
          type="button"
          role="radio"
          aria-checked={current === theme}
          aria-label={names[theme]}
          title={names[theme]}
          onClick={() => choose(theme)}
          className="inline-flex min-h-[2.75rem] min-w-[2.75rem] items-center justify-center"
        >
          <span
            className={cn(
              'block h-6 w-6 rounded-full border-2 shadow-[inset_0_0_6px_rgba(0,0,0,0.6)]',
              current === theme ? 'border-gold-light ring-2 ring-gold/40' : 'border-border-strong',
            )}
            style={{ background: SWATCH[theme] }}
          />
        </button>
      ))}
    </div>
  );
}
