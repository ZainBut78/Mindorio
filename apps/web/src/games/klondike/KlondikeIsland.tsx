'use client';

import { Button } from '@mindorio/ui';
import {
  counterEngine,
  type CounterConfig,
  type CounterMove,
  type CounterState,
} from '@mindorio/core/testing';
import { GameFrame } from '../shell/GameFrame';
import type { BoardProps, GameLabels } from '../shell/types';
import { useGameSession } from '../shell/useGameSession';

/**
 * REFERENCE ISLAND — the wiring every game copies:
 *   page (server) → <XxxIsland config labels /> (client) → useGameSession(engine, config)
 *                 → <GameFrame> (toolbar + casino-table board) → <XxxBoard state play hint />
 *
 * Klondike runs on the DUMMY counter engine until `feat/solitaire` lands the real one.
 * To switch: replace `counterEngine`/`DemoBoard` with `solitaireEngine` and a real board view.
 * Config comes from the route registry (`engine.config`), labels from the server (getGameLabels).
 */
export interface KlondikeLabels {
  note: string;
  add: string;
  /** "{done} of {total} cards dealt" with the placeholders already replaced is not possible on the
   *  server (state is client-side), so the template is passed and filled here. */
  progress: string;
}

export function KlondikeIsland({
  gameId,
  config,
  labels,
  extra,
}: {
  gameId: string;
  config: CounterConfig;
  labels: GameLabels;
  extra: KlondikeLabels;
}) {
  const session = useGameSession({ engine: counterEngine, config, gameId });
  return (
    <GameFrame session={session} labels={labels}>
      <DemoBoard
        state={session.state}
        play={session.play}
        hint={session.hint}
        disabled={session.won || session.status === 'paused'}
        extra={extra}
      />
    </GameFrame>
  );
}

function DemoBoard({
  state,
  play,
  hint,
  disabled,
  extra,
}: BoardProps<CounterState, CounterMove> & { extra: KlondikeLabels }) {
  const slots = Array.from({ length: state.target }, (_, i) => i < state.count);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-4 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2.5" aria-hidden="true">
        {slots.map((dealt, i) => (
          <div
            key={i}
            className={
              dealt
                ? 'h-16 w-[2.875rem] rounded-[5px] bg-card shadow-[0_2px_4px_rgba(0,0,0,0.5)]'
                : 'h-16 w-[2.875rem] rounded-[5px] border border-dashed border-gold/60'
            }
          />
        ))}
      </div>
      <p className="text-sm text-card">
        {extra.progress
          .replace('{done}', String(state.count))
          .replace('{total}', String(state.target))}
      </p>
      <Button
        variant="gold"
        disabled={disabled}
        onClick={() => play({ kind: 'add' })}
        className={
          hint ? 'ring-2 ring-gold-light ring-offset-2 ring-offset-transparent' : undefined
        }
      >
        {extra.add}
      </Button>
      <p className="max-w-md text-xs text-card/80">{extra.note}</p>
    </div>
  );
}
