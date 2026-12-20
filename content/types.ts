import type { Locale } from '@mindorio/core';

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

export interface RouteEntry {
  id: string;
  type: RouteType;
  /** Parent route id (breadcrumbs, hub listings). Absent only for the home route. */
  parent?: string;
  locales: Record<Locale, LocaleRoute>;
  /** Same page in every locale: locale → absolute path (e.g. "/tr/oyunlar/"). */
  alternates: Record<Locale, string>;
}

export interface TextSection {
  h2: string;
  paragraphs: string[];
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
