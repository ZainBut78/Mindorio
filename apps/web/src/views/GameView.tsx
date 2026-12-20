import { getTranslations } from 'next-intl/server';
import { getText } from '@mindorio/content';
import { videoGameJsonLd } from '@mindorio/seo';
import { Button, GameLayout } from '@mindorio/ui';
import { JsonLd } from '@/components/JsonLd';
import { Prose } from '@/components/Prose';
import { SiteRail } from '@/components/RailPanels';
import { PageIntro, type ViewProps } from './shared';
import { SITE_URL } from '@/lib/site';
import { pathOf } from '@mindorio/content';

/** Game page frame. The engine's client island will replace the placeholder inside `gameArea`. */
export async function GameView(props: ViewProps) {
  const { entry, locale } = props;
  const t = await getTranslations({ locale, namespace: 'page' });
  const c = await getTranslations({ locale, namespace: 'common' });
  const { text } = getText(locale, entry.id);
  const route = entry.locales[locale];

  return (
    <GameLayout
      adLabel={c('advertisement')}
      gameAreaLabel={t('gameArea')}
      rail={<SiteRail locale={locale} />}
      intro={<PageIntro {...props} lead={text.lead} />}
      toolbar={
        <>
          <Button disabled>{t('toolbarNew')}</Button>
          <Button disabled>{t('toolbarUndo')}</Button>
          <Button disabled>{t('toolbarHint')}</Button>
          <div className="ml-auto flex gap-5 text-sm text-muted">
            <span>
              {t('time')} <span className="font-serif text-base text-text">0:00</span>
            </span>
            <span>
              {t('moves')} <span className="font-serif text-base text-text">0</span>
            </span>
          </div>
        </>
      }
      gameArea={
        <p className="max-w-md text-center text-[1.0625rem] text-card">{t('comingSoon')}</p>
      }
    >
      <JsonLd
        data={videoGameJsonLd({
          name: route.h1,
          description: route.description,
          url: `${SITE_URL}${pathOf(entry, locale)}`,
          locale,
        })}
      />
      <Prose text={text} faqHeading={t('faq')} />
    </GameLayout>
  );
}
