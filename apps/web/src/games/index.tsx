import type { ReactNode } from 'react';
import type { Locale } from '@mindorio/core';
import type { RouteEntry } from '@mindorio/content';
import { DEFAULT_CONFIG } from '@mindorio/engine-lines';
import { LinesIsland } from './lines/LinesIsland';
import { solitaireConfigFor } from './solitaire/config';
import { getSolitaireLabels } from './solitaire/labels';
import { SolitaireIsland } from './solitaire/SolitaireIsland';
import { SudokuIsland } from './sudoku/SudokuIsland';
import { getSudokuLabels } from './sudoku/labels';
import { sudokuConfigFor } from './sudoku/config';
import { getLinesLabels } from './lines/labels';
import { getGameLabels } from './labels';
import { wordLists } from '@mindorio/engine-wordsearch/words';
import { wordSearchConfigFor } from './wordsearch/config';
import { getWordSearchLabels } from './wordsearch/labels';
import { WordSearchIsland } from './wordsearch/WordSearchIsland';
import { typingTexts } from '@mindorio/engine-typing/texts';
import { getTypingLabels } from './typing/labels';
import { LessonsIsland } from './typing/LessonsIsland';
import { TypingIsland } from './typing/TypingIsland';

/**
 * Picks the client island for a registry entry (by `entry.engine.id` + config) and hands it its
 * server-built labels. ADD YOUR GAME HERE: one branch per island, e.g.
 *   case 'sudoku': return <SudokuIsland gameId={entry.id} config={config} labels={labels} />;
 * Returns null for entries that have no island yet; the page then shows only its SEO text.
 */
export async function renderGameIsland(entry: RouteEntry, locale: Locale): Promise<ReactNode> {
  const engine = entry.engine;
  if (!engine) return null;
  const labels = await getGameLabels(entry, locale);

  switch (engine.id) {
    case 'solitaire':
      return (
        <SolitaireIsland
          gameId={entry.id}
          config={solitaireConfigFor(entry)}
          labels={labels}
          text={await getSolitaireLabels(locale)}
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
    case 'wordsearch':
      return (
        <WordSearchIsland
          gameId={entry.id}
          config={wordSearchConfigFor(entry, locale)}
          lists={wordLists(locale)}
          largeLetters={engine.config['largeLetters'] === true}
          labels={labels}
          text={await getWordSearchLabels(locale)}
        />
      );
    case 'typing':
      if (engine.config['mode'] === 'lessons')
        return <LessonsIsland labels={labels} text={await getTypingLabels(locale)} />;
      return (
        <TypingIsland
          language={locale}
          texts={typingTexts(locale)}
          labels={labels}
          text={await getTypingLabels(locale)}
        />
      );
    default:
      return null;
  }
}
