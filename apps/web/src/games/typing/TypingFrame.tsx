import type { ReactNode, Ref } from 'react';
import { BoardThemePicker, Button, GameBoard, GameToolbar } from '@mindorio/ui';
import { ToolIcon } from '../shell/ToolIcon';
import type { GameLabels } from '../shell/types';
import type { TypingLabels } from './labels';

/**
 * The same look as GameFrame, but without Undo, Hint and Pause: a typing test has none of them.
 * On phones the options are below the board, so that the text is close to the top.
 */
export function TypingFrame({
  frameRef,
  isReady,
  stats,
  options,
  isKeyboardShown,
  labels,
  text,
  onRestart,
  onToggleKeyboard,
  children,
}: {
  frameRef: Ref<HTMLDivElement>;
  isReady: boolean;
  stats: ReactNode;
  options: ReactNode;
  isKeyboardShown: boolean;
  labels: GameLabels;
  text: TypingLabels;
  onRestart: () => void;
  onToggleKeyboard: () => void;
  children: ReactNode;
}) {
  return (
    <div ref={frameRef} aria-busy={!isReady} className="flex scroll-mt-1 flex-col gap-2 sm:gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs text-muted sm:text-sm xl:justify-end xl:gap-x-5">
        <div className="mr-auto hidden xl:block">{options}</div>
        {stats}
      </div>
      <GameBoard label={labels.board} className="p-1.5 sm:p-4">
        {children}
      </GameBoard>
      <GameToolbar label={labels.controls}>
        <div className="flex gap-2">
          <Button onClick={onRestart}>
            <ToolIcon name="new" />
            {text.restart}
          </Button>
          <div className="hidden lg:block">
            <Button onClick={onToggleKeyboard}>
              {isKeyboardShown ? text.hideKeyboard : text.showKeyboard}
            </Button>
          </div>
        </div>
        <BoardThemePicker label={labels.tableColor} names={labels.felt} />
      </GameToolbar>
      <div className="xl:hidden">{options}</div>
    </div>
  );
}
