import type { EngineId, Locale } from '@mindorio/core';

export type RouteType = 'home' | 'hub' | 'game' | 'quiz' | 'brain' | 'legal';

export interface LocaleRoute {
  /** Path below /<locale>/, no leading or trailing slash. Empty string = the locale home. */
  slug: string;
  /** Full <title> (unique per locale). */
  title: string;
  /** Meta description (unique per locale). */
  description: string;
  /** The single H1 of the page. */
  h1: string;
  /** Marks machine-quality / placeholder translations that still need a native review. */
  translation?: 'todo';
}

/** JSON-safe value (config of an engine). */
export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/**
 * Which engine runs this page and with which settings. One engine serves many keyword pages:
 * e.g. several sudoku pages = `{ id: 'sudoku', config: { variant: 'killer', difficulty: 'hard' } }` entries.
 * `config` is typed by the engine package (see its `<Name>Config`) and validated there.
 */
export interface EngineRef {
  id: EngineId;
  config: { [key: string]: JsonValue };
}

export interface RouteEntry {
  id: string;
  type: RouteType;
  /**
   * The switch for a page that is not ready: `false` means no page, no sitemap, no hreflang and no
   * links. Delete the line (or write `true`) to bring the page back.
   */
  ready?: boolean;
  /** Parent route id (breadcrumbs, hub listings). Absent only for the home route. */
  parent?: string;
  /** Required for game / quiz / brain pages, forbidden elsewhere. */
  engine?: EngineRef;
  /** Only the locales where this page exists. A missing locale gets no page and no hreflang. */
  locales: Partial<Record<Locale, LocaleRoute>>;
  /** Each existing locale → its absolute path (e.g. "/tr/oyunlar/"). */
  alternates: Partial<Record<Locale, string>>;
  /**
   * Route id to link to in a locale this page does not have (the language switcher uses it).
   * Required when a locale is missing; the fallback page must exist in every locale.
   */
  fallback?: string;
}

export interface TextTable {
  head: string[];
  rows: string[][];
}

export interface TextSection {
  h2: string;
  paragraphs: string[];
  /** Shown below the paragraphs. */
  table?: TextTable;
}

export interface FaqItem {
  q: string;
  a: string;
}

/** Visible body copy of a page (rendered as plain HTML, FAQ included). */
export interface PageText {
  lead: string;
  sections: TextSection[];
  faq?: FaqItem[];
}

export type TextBundle = Record<string, PageText>;
