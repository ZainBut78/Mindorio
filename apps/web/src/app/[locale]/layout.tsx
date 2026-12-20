import type { Metadata, Viewport } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { LOCALES } from '@mindorio/core';
import { HREFLANG } from '@mindorio/seo';
import { LARGE_TEXT_INIT_SCRIPT } from '@mindorio/ui';
import { SITE_URL } from '@/lib/site';
import '../globals.css';

// Variable fonts: Playfair Display (covers 600/700) and Inter (covers 400/600/700).
// Every subset incl. latin-ext is bundled and loaded on demand via unicode-range (Turkish ğ ş ı İ,
// Polish ą ę ł ś ż ź ć ń ó, Portuguese all render in the real fonts); only `latin` is PRELOADED so the
// English LCP stays lean. display:swap + next/font's size-adjusted fallback avoids layout shift.
const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = { metadataBase: new URL(SITE_URL) };

export const viewport: Viewport = {
  themeColor: '#0d0b0a',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(LOCALES, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html
      lang={HREFLANG[locale]}
      className={`${playfair.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies the saved "Large text" choice before first paint → no flash, no layout shift. */}
        <script dangerouslySetInnerHTML={{ __html: LARGE_TEXT_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
