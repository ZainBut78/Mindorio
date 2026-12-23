import type { WordSearchState } from '@mindorio/engine-wordsearch';
import { cn, Label } from '@mindorio/ui';
import type { WordSearchLabels } from './labels';

/** "RIVER" as "River", by the rules of the language. */
export function wordName(text: string, language: string): string {
  return text.charAt(0) + text.slice(1).toLocaleLowerCase(language);
}

/** The words to find. Found words are crossed out. */
export function WordList({ state, labels }: { state: WordSearchState; labels: WordSearchLabels }) {
  const { language, theme, level } = state.settings;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <Label>{labels.findWords}</Label>
        <span data-settings className="text-sm text-muted">
          {labels.themes[theme]} · {labels.levels[level]}
        </span>
      </div>
      <ul
        data-word-list
        className="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-x-2 gap-y-1.5"
      >
        {state.words.map(({ text, found }) => (
          <li
            key={text}
            data-found-word={found ? '' : undefined}
            className={cn('text-[1.0625rem]', found ? 'text-faint line-through' : 'text-text')}
          >
            {wordName(text, language)}
            {found ? <span className="sr-only">, {labels.found}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
