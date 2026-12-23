import { LEVELS, THEMES, type WordSearchSettings } from '@mindorio/engine-wordsearch';
import { Choice } from '../shell/Choice';
import type { WordSearchLabels } from './labels';

export function GameOptions({
  settings,
  labels,
  onChoose,
}: {
  settings: WordSearchSettings;
  labels: WordSearchLabels;
  onChoose: (change: Partial<WordSearchSettings>) => void;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
      <Choice
        name={labels.theme}
        value={settings.theme}
        values={THEMES}
        names={labels.themes}
        onChoose={(theme) => onChoose({ theme })}
      />
      <Choice
        name={labels.level}
        value={settings.level}
        values={LEVELS}
        names={labels.levels}
        onChoose={(level) => onChoose({ level })}
      />
    </div>
  );
}
