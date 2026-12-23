import type { WordSearchState } from '@mindorio/engine-wordsearch';
import { cn, Label } from '@mindorio/ui';
import type { WordSearchLabels } from './labels';

/** "RIVER" as "River", by the rules of the language. */
export function wordName(text: string, language: string): string {
  return text.charAt(0) + text.slice(1).toLocaleLowerCase(language);
}

/**
 * The words to find. Found words are crossed out. On phones the list is small and has 3 columns, so
 * that it fits on the first screen together with the grid. `message` is the last hint or answer.
 */
export function WordList({
  state,
  message,
  labels,
}: {
  state: WordSearchState;
  message: string;
  labels: WordSearchLabels;
}) {
  const { language, theme, level } = state.settings;
  return (
    <div className="flex flex-col gap-1 sm:gap-2.5">
      <div className="hidden flex-wrap items-baseline justify-between gap-x-3 sm:flex">
        <Label>{labels.findWords}</Label>
        <span data-settings className="text-sm text-muted">
          {labels.themes[theme]} · {labels.levels[level]}
        </span>
      </div>
      <ul
        data-word-list
        aria-label={labels.findWords}
        className="grid grid-cols-3 gap-x-2 gap-y-0.5 sm:grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] sm:gap-y-1.5"
      >
        {state.words.map(({ text, found }) => (
          <li
            key={text}
            data-found-word={found ? '' : undefined}
            className={cn(
              'text-[0.9375rem] leading-5 sm:text-[1.0625rem] sm:leading-6',
              found ? 'text-faint line-through' : 'text-text',
            )}
          >
            {wordName(text, language)}
            {found ? <span className="sr-only">, {labels.found}</span> : null}
          </li>
        ))}
      </ul>
      <p role="status" className="min-h-4 text-xs leading-4 text-gold-light sm:min-h-5 sm:text-sm">
        {message}
      </p>
    </div>
  );
}
