import { STORAGE_PREFIX } from '@mindorio/core';

/** localStorage keys (without the "mindorio:" prefix, see core/storage). */
export const LARGE_TEXT_KEY = 'largeText';
export const BOARD_THEME_KEY = 'boardTheme';

export const BOARD_THEMES = ['red', 'green', 'navy'] as const;
export type BoardTheme = (typeof BOARD_THEMES)[number];
export const DEFAULT_BOARD_THEME: BoardTheme = 'red';

export function isBoardTheme(value: unknown): value is BoardTheme {
  return typeof value === 'string' && (BOARD_THEMES as readonly string[]).includes(value);
}

/**
 * Inline <head> script: applies saved UI preferences to <html> before first paint
 * (no flash, no layout shift, no hydration mismatch on the game board):
 *  - Large text      → data-large-text="true"
 *  - Board felt theme → data-board-theme="green" | "navy" (red is the default)
 * Must stay in sync with the writers in LargeTextToggle / BoardThemePicker (JSON values).
 */
export const PREFS_INIT_SCRIPT =
  `try{var d=document.documentElement,s=localStorage;` +
  `if(s.getItem('${STORAGE_PREFIX}${LARGE_TEXT_KEY}')==='true')d.dataset.largeText='true';` +
  `var b=JSON.parse(s.getItem('${STORAGE_PREFIX}${BOARD_THEME_KEY}')||'null');` +
  `if(b==='green'||b==='navy')d.dataset.boardTheme=b}catch(e){}`;
