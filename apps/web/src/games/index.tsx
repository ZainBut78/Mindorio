import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import type { Locale } from '@mindorio/core';
import type { RouteEntry } from '@mindorio/content';
import { DEFAULT_CONFIG } from '@mindorio/engine-lines';
import { KlondikeIsland } from './klondike/KlondikeIsland';
import { LinesIsland } from './lines/LinesIsland';
import { SudokuIsland } from './sudoku/SudokuIsland';
import { getSudokuLabels } from './sudoku/labels';
import { sudokuConfigFor } from './sudoku/config';
import { getLinesLabels } from './lines/labels';
import { getGameLabels } from './labels';

/**
 * Picks the client island for a registry entry (by `entry.engine.id` + config) and hands it its
 * server-built labels. ADD YOUR GAME HERE: one branch per island, e.g.
 *   case 'sudoku': return <SudokuIsland gameId={entry.id} config={config} labels={labels} />;
 * Returns null for entries that have no island yet; the page then shows only its SEO text.
 */
export async function renderGameIsland(entry: RouteEntry, locale: Locale): Promise<ReactNode> {
  const engine = entry.engine;
  if (!engine) return null;
  const labels = await getGameLabels(locale);
  const t = await getTranslations({ locale, namespace: 'page' });

  switch (engine.id) {
    case 'solitaire':
      return (
        <KlondikeIsland
          gameId={entry.id}
          config={{ maxTarget: engine.config['drawCount'] === 3 ? 8 : 6 }}
          labels={labels}
          extra={{ note: t('demoNote'), add: t('demoAdd'), progress: t('demoProgress') }}
        />
      );
    case 'lines':
      return (
        <LinesIsland
          gameId={entry.id}
          config={DEFAULT_CONFIG}
          labels={labels}
          text={await getLinesLabels(locale)}
        />
      );
    case 'sudoku':
      return (
        <SudokuIsland
          gameId={entry.id}
          config={sudokuConfigFor(entry)}
          labels={labels}
          text={await getSudokuLabels(locale)}
        />
      );
    default:
      return null;
  }
}
