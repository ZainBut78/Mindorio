import { checkEngineContract } from '@mindorio/core/testing';
import { describe, expect, it } from 'vitest';
import { configWith, KILLER_PUZZLE, PUZZLE } from './fixtures';
import { ENGINE_STATUS, sudokuEngine } from './index';

describe('@mindorio/engine-sudoku', () => {
  it('honours the GameEngine contract (determinism, immutability, serialisation, random games)', () => {
    const { violations, report } = checkEngineContract({
      engine: sudokuEngine,
      // With a mistake limit, random games always end (without it they could go on forever).
      config: configWith({ puzzles: [PUZZLE], mistakeLimit: 3 }),
      games: 30,
      maxMoves: 60,
      // Erasing an empty cell is never allowed at the start.
      invalidMove: { kind: 'erase', cell: 0 },
    });
    expect(violations).toEqual([]);
    expect(report.games).toBe(30);
  }, 60_000);

  it('honours the contract for killer too', () => {
    const { violations } = checkEngineContract({
      engine: sudokuEngine,
      config: configWith({ variant: 'killer', puzzles: [KILLER_PUZZLE], mistakeLimit: 3 }),
      games: 30,
      maxMoves: 90,
      invalidMove: { kind: 'erase', cell: 0 },
    });
    expect(violations).toEqual([]);
  }, 60_000);

  it('exposes its engine id and status', () => {
    expect(sudokuEngine.id).toBe('sudoku');
    expect(ENGINE_STATUS).toBe('ready');
  });
});
