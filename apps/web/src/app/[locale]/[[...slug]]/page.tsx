import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { LOCALES } from '@mindorio/core';
import type { Locale } from '@mindorio/core';
import { allStaticParams, findEntry, getText } from '@mindorio/content';
import { buildMetadata } from '@mindorio/seo';
import { SiteShell } from '@/components/SiteShell';
import { INDEXING, SITE_URL } from '@/lib/site';
import { BrainView } from '@/views/BrainView';
import { GameView } from '@/views/GameView';
import { HomeView } from '@/views/HomeView';
import { HubView } from '@/views/HubView';
import { LegalView } from '@/views/LegalView';
import { QuizView } from '@/views/QuizView';

type Params = Promise<{ locale: string; slug?: string[] }>;

export const dynamicParams = false;

/** One page per (locale × registry entry): new keyword page = new entry in content/routes.json. */
export function generateStaticParams() {
  return allStaticParams();
}

function resolve(locale: string, slug: string[] | undefined) {
  if (!hasLocale(LOCALES, locale)) return null;
  const entry = findEntry(locale, slug);
  return entry ? { locale: locale as Locale, entry } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const found = resolve(locale, slug);
  if (!found) return {};
  return buildMetadata({
    entry: found.entry,
    locale: found.locale,
    siteUrl: SITE_URL,
    indexing: INDEXING,
  });
}

export default async function Page({ params }: { params: Params }) {
  const { locale: rawLocale, slug } = await params;
  const found = resolve(rawLocale, slug);
  if (!found) notFound();
  const { locale, entry } = found;
  setRequestLocale(locale);

  const props = { entry, locale, todoTranslate: getText(locale, entry.id).todoTranslate };

  let view;
  switch (entry.type) {
    case 'home':
      view = <HomeView {...props} />;
      break;
    case 'hub':
      view = <HubView {...props} />;
      break;
    case 'game':
      view = <GameView {...props} />;
      break;
    case 'quiz':
      view = <QuizView {...props} />;
      break;
    case 'brain':
      view = <BrainView {...props} />;
      break;
    case 'legal':
      view = <LegalView {...props} />;
      break;
  }

  return (
    <SiteShell entry={entry} locale={locale}>
      {view}
    </SiteShell>
  );
}
