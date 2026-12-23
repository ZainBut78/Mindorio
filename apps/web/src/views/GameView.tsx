import { getTranslations } from 'next-intl/server';
import { getText } from '@mindorio/content';
import { videoGameJsonLd } from '@mindorio/seo';
import { GameLayout } from '@mindorio/ui';
import { renderGameIsland } from '@/games';
import { JsonLd } from '@/components/JsonLd';
import { Prose } from '@/components/Prose';
import { SiteRail } from '@/components/RailPanels';
import { RelatedGames } from '@/components/RelatedGames';
import { SisterPages } from '@/components/SisterPages';
import { PageIntro, type ViewProps } from './shared';
import { adLabelFor } from '@/lib/ads';
import { SITE_URL } from '@/lib/site';
import { pathOf, routeFor } from '@mindorio/content';

/** Game page: server-rendered SEO text around ONE client island (see src/games/). */
export async function GameView(props: ViewProps) {
  const { entry, locale } = props;
  const t = await getTranslations({ locale, namespace: 'page' });
  const island = await renderGameIsland(entry, locale);
  const text = getText(locale, entry.id);
  const route = routeFor(entry, locale);
  const engineId = entry.engine?.id;

  return (
    <GameLayout
      adLabel={await adLabelFor(locale)}
      rail={<SiteRail locale={locale} />}
      intro={<PageIntro {...props} />}
      game={island}
    >
      <JsonLd
        data={videoGameJsonLd({
          name: route.h1,
          description: route.description,
          url: `${SITE_URL}${pathOf(entry, locale)}`,
          locale,
        })}
      />
      {engineId === 'sudoku' ||
      engineId === 'solitaire' ||
      engineId === 'wordsearch' ||
      engineId === 'typing' ? (
        <SisterPages current={entry} engineId={engineId} locale={locale} />
      ) : null}
      <p className="max-w-3xl text-[1.0625rem] leading-relaxed text-muted">{text.lead}</p>
      <Prose text={text} faqHeading={t('faq')} />
      <RelatedGames current={entry} locale={locale} />
    </GameLayout>
  );
}
