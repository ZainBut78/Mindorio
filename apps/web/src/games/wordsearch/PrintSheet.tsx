import type { CSSProperties } from 'react';
import type { WordSearchState } from '@mindorio/engine-wordsearch';
import { cn } from '@mindorio/ui';
import type { WordSearchLabels } from './labels';
import { wordName } from './WordList';
import styles from './wordsearch.module.css';

function PrintGrid({ state, showAnswers }: { state: WordSearchState; showAnswers: boolean }) {
  const wordCells = new Set(state.words.flatMap((word) => word.cells));
  return (
    <div className={styles.printGrid} style={{ '--size': state.size } as CSSProperties}>
      {state.letters.map((letter, cell) => (
        <span
          key={cell}
          className={cn(styles.cell, showAnswers && !wordCells.has(cell) && styles.otherLetter)}
        >
          {letter}
        </span>
      ))}
    </div>
  );
}

/** What comes out of the printer: the puzzle on page one, the answers on page two. */
export function PrintSheet({
  state,
  largeLetters,
  labels,
}: {
  state: WordSearchState;
  largeLetters: boolean;
  labels: WordSearchLabels;
}) {
  const theme = labels.themes[state.settings.theme];
  return (
    <div
      data-print-sheet
      aria-hidden="true"
      className={cn(styles.sheet, largeLetters && styles.largeLetters)}
    >
      <section className={styles.page}>
        <h2>
          {labels.title}: {theme}
        </h2>
        <PrintGrid state={state} showAnswers={false} />
        <ul className={styles.printWords}>
          {state.words.map(({ text }) => (
            <li key={text}>☐ {wordName(text, state.settings.language)}</li>
          ))}
        </ul>
      </section>
      <section className={styles.page}>
        <h2>
          {labels.answers}: {theme}
        </h2>
        <PrintGrid state={state} showAnswers />
      </section>
    </div>
  );
}
