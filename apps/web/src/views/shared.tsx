import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import type { RouteEntry } from '@mindorio/content';
import { ancestry, pathOf, routeFor } from '@mindorio/content';
import { breadcrumbJsonLd } from '@mindorio/seo';
import { Breadcrumbs } from '@mindorio/ui';
import { JsonLd } from '@/components/JsonLd';
import { SITE_URL } from '@/lib/site';

export interface ViewProps {
  entry: RouteEntry;
  locale: Locale;
  /** English text is shown because this locale has no translation of the body yet. */
  todoTranslate: boolean;
}

/** Breadcrumb trail for non-home pages (home shows just the brand, so it gets none). */
export function crumbsFor(entry: RouteEntry, locale: Locale) {
  return ancestry(entry).map((e) => ({
    name: e.type === 'home' ? 'Mindorio' : routeFor(e, locale).h1,
    href: pathOf(e, locale),
  }));
}

export async function PageIntro({
  entry,
  locale,
  lead,
  todoTranslate,
  children,
}: ViewProps & { lead?: string; children?: ReactNode }) {
  const c = await getTranslations({ locale, namespace: 'common' });
  const crumbs = crumbsFor(entry, locale);
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd(crumbs.map((x) => ({ name: x.name, url: `${SITE_URL}${x.href}` })))}
      />
      <Breadcrumbs label={c('breadcrumb')} items={crumbs} />
      <header className="flex flex-col gap-3">
        <h1 className="font-serif text-[1.75rem] leading-tight text-text sm:text-[2.5rem]">
          {routeFor(entry, locale).h1}
        </h1>
        {lead ? (
          <p className="max-w-3xl text-[1.0625rem] leading-relaxed text-muted">{lead}</p>
        ) : null}
        {children}
      </header>
      {todoTranslate && (
        <p
          role="note"
          className="rounded-md border border-dashed border-border-strong p-3 text-sm text-faint"
        >
          {c('todoTranslate')}
        </p>
      )}
    </>
  );
}
