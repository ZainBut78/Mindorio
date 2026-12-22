import type { Difficulty } from '@mindorio/core';
import easy from '../puzzles/easy.json';
import evil from '../puzzles/evil.json';
import expert from '../puzzles/expert.json';
import hard from '../puzzles/hard.json';
import killerEasy from '../puzzles/killer-easy.json';
import killerHard from '../puzzles/killer-hard.json';
import killerMedium from '../puzzles/killer-medium.json';
import medium from '../puzzles/medium.json';
import type { Puzzle, Variant } from './types';

/**
 * The puzzle files, one per variant and difficulty. Only the server imports this module (package export "./bank"),
 * so a page never ships the other levels to the browser.
 */
const BANKS: Record<Variant, Partial<Record<Difficulty, readonly Puzzle[]>>> = {
  classic: {
    easy: easy.puzzles,
    medium: medium.puzzles,
    hard: hard.puzzles,
    expert: expert.puzzles,
    evil: evil.puzzles,
  },
  killer: {
    easy: killerEasy.puzzles,
    medium: killerMedium.puzzles,
    hard: killerHard.puzzles,
  },
};

export function puzzleBank(variant: Variant, difficulty: Difficulty): readonly Puzzle[] {
  const puzzles = BANKS[variant][difficulty];
  if (!puzzles) throw new Error(`sudoku: no ${variant} puzzles for ${difficulty}`);
  return puzzles;
}
