import { describe, expect, it } from 'vitest';
import { checkEngineContract } from '@mindorio/core/testing';
import { configFor } from './fixtures';
import { ENGINE_STATUS, LEVELS, wordsearchEngine } from './index';

describe('@mindorio/engine-wordsearch', () => {
  it.each(LEVELS)(
    'honours the GameEngine contract: %s',
    (level) => {
      const { violations, report } = checkEngineContract({
        engine: wordsearchEngine,
        config: configFor({ level }),
        games: 50,
        invalidMove: { kind: 'select', from: 0, to: 0 },
      });
      expect(violations).toEqual([]);
      // Every word can be found, so every random game is won.
      expect(report.won).toBe(50);
    },
    30_000,
  );

  it('exposes its engine id and status', () => {
    expect(wordsearchEngine.id).toBe('wordsearch');
    expect(ENGINE_STATUS).toBe('ready');
  });
});
