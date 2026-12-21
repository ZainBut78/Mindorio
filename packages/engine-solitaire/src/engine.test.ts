import { describe, expect, it } from 'vitest';
import { checkEngineContract } from '@mindorio/core/testing';
import { DEFAULT_CONFIG, ENGINE_STATUS, solitaireEngine } from './index';

describe('@mindorio/engine-solitaire', () => {
  it('honours the GameEngine contract (determinism, immutability, serialisation, random games)', () => {
    const { violations, report } = checkEngineContract({
      engine: solitaireEngine,
      config: DEFAULT_CONFIG,
      games: 200,
      // invalidMove: { kind: '…' },  // add one once you have real move kinds
    });
    expect(violations).toEqual([]);
    expect(report.games).toBe(200);
  });

  it('exposes its engine id and status', () => {
    expect(solitaireEngine.id).toBe('solitaire');
    expect(['skeleton', 'ready']).toContain(ENGINE_STATUS);
  });

  // TODO(engine owner): one test per rule — see ENGINE_GUIDE.md ("100% of the rules are covered").
});
