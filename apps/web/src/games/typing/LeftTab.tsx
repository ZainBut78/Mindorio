import { Button } from '@mindorio/ui';
import type { TypingLabels } from './labels';

/** Shown when the player opened another tab in the middle of a test. */
export function LeftTab({ labels, onRestart }: { labels: TypingLabels; onRestart: () => void }) {
  return (
    <div
      role="status"
      data-left-tab
      className="my-auto flex flex-col items-center gap-3 rounded-lg bg-bg/90 p-6 text-center text-card"
    >
      <p className="max-w-md">{labels.leftTab}</p>
      <Button variant="gold" onClick={onRestart}>
        {labels.tryAgain}
      </Button>
    </div>
  );
}
