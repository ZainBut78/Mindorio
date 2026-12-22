import { describe, expect, it } from 'vitest';
import { checkEngineContract } from '@mindorio/core/testing';
import { DEFAULT_CONFIG, ENGINE_STATUS, linesEngine } from './index';

describe('@mindorio/engine-lines', () => {
  it('honours the GameEngine contract (determinism, immutability, serialisation, random games)', () => {
    const { violations, report } = checkEngineContract({
      engine: linesEngine,
      config: DEFAULT_CONFIG,
      games: 50,
      // Moving a ball onto its own cell is never valid.
      invalidMove: { kind: 'move', from: 0, to: 0 },
    });
    expect(violations).toEqual([]);
    expect(report.games).toBe(50);
    expect(report.won).toBe(0); // endless game: nobody wins
  }, 30_000); // the harness replays every move of 50 full games: about 8 seconds

  it('exposes its engine id, default config and status', () => {
    expect(linesEngine.id).toBe('lines');
    expect(DEFAULT_CONFIG).toEqual({ mode: 'classic' });
    expect(ENGINE_STATUS).toBe('ready');
  });
});
