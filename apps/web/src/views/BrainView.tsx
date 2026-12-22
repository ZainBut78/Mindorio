import { getTranslations } from 'next-intl/server';
import { getText, pathOf, routeFor } from '@mindorio/content';
import { webApplicationJsonLd } from '@mindorio/seo';
import { Badge, Button, PageLayout, Panel } from '@mindorio/ui';
import { JsonLd } from '@/components/JsonLd';
import { Prose } from '@/components/Prose';
import { SiteRail } from '@/components/RailPanels';
import { SITE_URL } from '@/lib/site';
import { PageIntro, type ViewProps } from './shared';

export async function BrainView(props: ViewProps) {
  const { entry, locale } = props;
  const t = await getTranslations({ locale, namespace: 'page' });
  const h = await getTranslations({ locale, namespace: 'home' });
  const c = await getTranslations({ locale, namespace: 'common' });
  const { text } = getText(locale, entry.id);
  const route = routeFor(entry, locale);

  return (
    <PageLayout rail={<SiteRail locale={locale} />} adLabel={c('advertisement')}>
      <JsonLd
        data={webApplicationJsonLd({
          name: route.h1,
          description: route.description,
          url: `${SITE_URL}${pathOf(entry, locale)}`,
          locale,
        })}
      />
      <PageIntro {...props} lead={text.lead} />
      <Panel as="section" highlight className="flex flex-col items-start gap-4 p-6">
        <Badge>{h('beta')}</Badge>
        <p className="text-[1.0625rem] text-muted">{t('brainSoon')}</p>
        <Button variant="gold" disabled>
          {t('brainStart')}
        </Button>
        <p className="text-sm text-faint">{t('brainNote')}</p>
      </Panel>
      <Prose text={text} faqHeading={t('faq')} />
    </PageLayout>
  );
}
