import { getTranslations } from 'next-intl/server';
import { getText } from '@mindorio/content';
import { PageLayout } from '@mindorio/ui';
import { Prose } from '@/components/Prose';
import { SiteRail } from '@/components/RailPanels';
import { PageIntro, type ViewProps } from './shared';

export async function LegalView(props: ViewProps) {
  const { entry, locale } = props;
  const t = await getTranslations({ locale, namespace: 'page' });
  const c = await getTranslations({ locale, namespace: 'common' });
  const { text } = getText(locale, entry.id);

  return (
    <PageLayout rail={<SiteRail locale={locale} />} adLabel={c('advertisement')}>
      <PageIntro {...props} lead={text.lead} />
      <Prose text={text} faqHeading={t('faq')} />
    </PageLayout>
  );
}
