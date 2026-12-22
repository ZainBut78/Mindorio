import type { Locale } from '@mindorio/core';
import { DEFAULT_LOCALE, LOCALES } from '@mindorio/core';
import type { RouteEntry } from '@mindorio/content';
import { hasLocale, pathOf, routeFor } from '@mindorio/content';
import { absoluteUrl, DEFAULT_OG_IMAGE, HREFLANG, OG_LOCALE, SITE_NAME } from './config';

/** Structurally compatible with Next.js `Metadata` (kept free of a `next` dependency). */
export interface PageMetadata {
  title: string;
  description: string;
  alternates: { canonical: string; languages: Record<string, string> };
  robots: { index: boolean; follow: boolean };
  openGraph: {
    type: 'website';
    siteName: string;
    title: string;
    description: string;
    url: string;
    locale: string;
    alternateLocale: string[];
    images: { url: string; width: number; height: number; alt: string }[];
  };
  twitter: {
    card: 'summary_large_image';
    title: string;
    description: string;
    images: string[];
  };
}

export interface BuildMetadataOptions {
  entry: RouteEntry;
  locale: Locale;
  siteUrl: string;
  indexing: boolean;
  /** Absolute path of the share image on the site. */
  ogImagePath?: string;
}

/** hreflang map: one URL per locale plus `x-default` → the /en/ version. */
export function buildHreflang(entry: RouteEntry, siteUrl: string): Record<string, string> {
  const languages: Record<string, string> = {};
  // Only the languages where this page exists are listed.
  for (const locale of LOCALES) {
    if (hasLocale(entry, locale))
      languages[HREFLANG[locale]] = absoluteUrl(siteUrl, pathOf(entry, locale));
  }
  if (hasLocale(entry, DEFAULT_LOCALE)) {
    languages['x-default'] = absoluteUrl(siteUrl, pathOf(entry, DEFAULT_LOCALE));
  }
  return languages;
}

export function canonicalUrl(entry: RouteEntry, locale: Locale, siteUrl: string): string {
  return absoluteUrl(siteUrl, pathOf(entry, locale));
}

export function buildMetadata(options: BuildMetadataOptions): PageMetadata {
  const { entry, locale, siteUrl, indexing } = options;
  const route = routeFor(entry, locale);
  const url = canonicalUrl(entry, locale, siteUrl);
  const image = {
    url: absoluteUrl(siteUrl, options.ogImagePath ?? DEFAULT_OG_IMAGE.path),
    width: DEFAULT_OG_IMAGE.width,
    height: DEFAULT_OG_IMAGE.height,
    alt: DEFAULT_OG_IMAGE.alt,
  };
  return {
    title: route.title,
    description: route.description,
    alternates: { canonical: url, languages: buildHreflang(entry, siteUrl) },
    robots: { index: indexing, follow: indexing },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title: route.title,
      description: route.description,
      url,
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: route.title,
      description: route.description,
      images: [image.url],
    },
  };
}
