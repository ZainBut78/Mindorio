import { checkEngineContract } from '@mindorio/core/testing';
import { describe, expect, it } from 'vitest';
import { ALL_CONFIGS } from './fixtures';
import { ENGINE_STATUS, solitaireEngine } from './index';

describe('@mindorio/engine-solitaire', () => {
  it.each(ALL_CONFIGS)(
    '%s honours the GameEngine contract',
    (_, config) => {
      const { violations, report } = checkEngineContract({
        engine: solitaireEngine,
        config,
        games: 25,
        maxMoves: 120,
        // Random moves can turn the stock over, or move a card back and forth, without an end.
        canGoOnForever: true,
        invalidMove: { kind: 'cards', from: 0, to: 0, count: 1 },
      });
      expect(violations).toEqual([]);
      expect(report.games).toBe(25);
    },
    30_000,
  );

  it('exposes its engine id and is ready', () => {
    expect(solitaireEngine.id).toBe('solitaire');
    expect(ENGINE_STATUS).toBe('ready');
  });
});
