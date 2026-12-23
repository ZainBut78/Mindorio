import type { SolitaireConfig } from '@mindorio/engine-solitaire';
import { cn } from '@mindorio/ui';
import type { SolitaireLabels } from './labels';

type Option = Partial<Pick<SolitaireConfig, 'drawCount' | 'suits'>>;

/** Only these games have something to choose. */
export const hasOptions = ({ variant }: SolitaireConfig): boolean =>
  variant === 'klondike' || variant === 'spider';

/** The choices of each game: how many cards to draw, or how many suits. */
function choicesFor(config: SolitaireConfig, labels: SolitaireLabels) {
  if (config.variant === 'klondike') {
    return {
      name: labels.drawOptions,
      choices: ([1, 3] as const).map((drawCount) => ({
        label: labels.draw[drawCount],
        option: { drawCount } as Option,
        chosen: config.drawCount === drawCount,
      })),
    };
  }
  return {
    name: labels.suitOptions,
    choices: ([1, 2, 4] as const).map((suits) => ({
      label: labels.suitCount[suits],
      option: { suits } as Option,
      chosen: config.suits === suits,
    })),
  };
}

/** "Draw 1 / Draw 3" or "1 / 2 / 4 suits". */
export function VariantOptions({
  config,
  labels,
  onChoose,
}: {
  config: SolitaireConfig;
  labels: SolitaireLabels;
  onChoose: (option: Option) => void;
}) {
  const { name, choices } = choicesFor(config, labels);
  return (
    <div role="group" aria-label={name} className="flex">
      {choices.map(({ label, option, chosen }) => (
        <button
          key={label}
          type="button"
          aria-pressed={chosen}
          onClick={() => {
            if (!chosen) onChoose(option);
          }}
          className={cn(
            'min-h-[2.75rem] border px-3.5 text-sm font-semibold first:rounded-l-md last:rounded-r-md',
            chosen
              ? 'border-gold bg-gold text-surface'
              : 'border-border-strong bg-surface text-muted hover:text-gold-light',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
