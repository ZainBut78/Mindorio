import { getTranslations } from 'next-intl/server';
import { childrenOf, getText, hasLocale, pathOf, routeFor } from '@mindorio/content';
import { Label, PageLayout, Panel } from '@mindorio/ui';
import { Prose } from '@/components/Prose';
import { SiteRail } from '@/components/RailPanels';
import { PageIntro, type ViewProps } from './shared';

export async function HubView(props: ViewProps) {
  const { entry, locale } = props;
  const t = await getTranslations({ locale, namespace: 'page' });
  const c = await getTranslations({ locale, namespace: 'common' });
  const { text } = getText(locale, entry.id);
  const kids = childrenOf(entry.id);

  return (
    <PageLayout rail={<SiteRail locale={locale} />} adLabel={c('advertisement')}>
      <PageIntro {...props} lead={text.lead} />
      <section aria-labelledby="hub-list" className="flex flex-col gap-3.5">
        <h2 id="hub-list" className="font-serif text-[1.375rem] text-text">
          {t('inSection')}
        </h2>
        <div className="grid gap-3.5 sm:grid-cols-2">
          {kids
            .filter((k) => hasLocale(k, locale))
            .map((k) => (
              <Panel
                key={k.id}
                as="a"
                href={pathOf(k, locale)}
                className="flex flex-col gap-1.5 p-5"
              >
                <Label>{t('open')}</Label>
                <span className="font-serif text-xl font-bold text-text">
                  {routeFor(k, locale).h1}
                </span>
                <span className="text-sm text-muted">{routeFor(k, locale).description}</span>
              </Panel>
            ))}
        </div>
      </section>
      <Prose text={text} faqHeading={t('faq')} />
    </PageLayout>
  );
}
