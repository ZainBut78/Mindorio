import { getTranslations } from 'next-intl/server';
import { getText } from '@mindorio/content';
import { Button, PageLayout, Panel } from '@mindorio/ui';
import { Prose } from '@/components/Prose';
import { SiteRail } from '@/components/RailPanels';
import { PageIntro, type ViewProps } from './shared';

export async function QuizView(props: ViewProps) {
  const { entry, locale } = props;
  const t = await getTranslations({ locale, namespace: 'page' });
  const c = await getTranslations({ locale, namespace: 'common' });
  const { text } = getText(locale, entry.id);

  return (
    <PageLayout rail={<SiteRail locale={locale} />} adLabel={c('advertisement')}>
      <PageIntro {...props} lead={text.lead} />
      <Panel as="section" className="flex flex-col items-start gap-4 p-6">
        <p className="text-[1.0625rem] text-muted">{t('riddleSoon')}</p>
        <Button disabled>{t('toolbarHint')}</Button>
      </Panel>
      <Prose text={text} faqHeading={t('faq')} />
    </PageLayout>
  );
}
