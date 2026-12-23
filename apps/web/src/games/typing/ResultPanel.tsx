import { useEffect, useRef, type ReactNode } from 'react';
import type { TypingResults } from '@mindorio/engine-typing';
import type { TypingLabels } from './labels';

/** The numbers after a test or an exercise. `children` are the buttons and links below them. */
export function ResultPanel({
  title,
  results,
  best,
  language,
  labels,
  children,
}: {
  title: string;
  results: TypingResults;
  /** The best WPM so far. Not for exercises. */
  best?: number;
  language: string;
  labels: TypingLabels;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  // Not on a button: the player is still typing, and Space would press it.
  useEffect(() => panel.current?.focus(), []);

  const numbers = [
    [labels.wpm, results.wpm],
    [labels.accuracy, `${results.accuracy}%`],
    [labels.mistakes, results.mistakes],
  ];
  return (
    <div
      ref={panel}
      tabIndex={-1}
      role="group"
      aria-label={title}
      data-typing-result
      onKeyDown={(event) => {
        // Space would scroll the page away from the result.
        if (event.key === ' ' && event.target === panel.current) event.preventDefault();
      }}
      className="my-auto flex flex-col items-center gap-3 rounded-lg bg-bg/90 p-4 text-center text-card outline-none"
    >
      <p className="font-serif text-2xl font-bold text-gold-light sm:text-3xl">{title}</p>
      <dl className="flex flex-wrap justify-center gap-x-6 gap-y-1">
        {numbers.map(([name, value]) => (
          <div key={name} className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{name}</dt>
            <dd className="font-serif text-3xl font-bold sm:text-4xl">{value}</dd>
          </div>
        ))}
      </dl>
      {best === undefined ? null : (
        <p>
          {labels.best}: <strong data-best>{best}</strong> {labels.wpm}
        </p>
      )}
      {results.weakKeys.length > 0 ? (
        <p className="flex flex-wrap items-center justify-center gap-1.5">
          {labels.weakKeys}:
          {results.weakKeys.map((key) => (
            <kbd
              key={key}
              className="rounded border border-gold bg-surface px-2 py-0.5 font-sans font-semibold"
            >
              {key === ' ' ? labels.space : key.toLocaleUpperCase(language)}
            </kbd>
          ))}
        </p>
      ) : null}
      {children}
    </div>
  );
}
