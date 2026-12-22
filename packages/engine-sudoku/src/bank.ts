import type { Difficulty } from '@mindorio/core';
import easy from '../puzzles/easy.json';
import evil from '../puzzles/evil.json';
import expert from '../puzzles/expert.json';
import hard from '../puzzles/hard.json';
import medium from '../puzzles/medium.json';
import type { Puzzle } from './types';

/**
 * The puzzle files, one per difficulty. Only the server imports this module (package export "./bank"),
 * so a page never ships the other levels to the browser.
 */
const BANKS: Record<Difficulty, readonly Puzzle[]> = {
  easy: easy.puzzles,
  medium: medium.puzzles,
  hard: hard.puzzles,
  expert: expert.puzzles,
  evil: evil.puzzles,
};

export function puzzleBank(difficulty: Difficulty): readonly Puzzle[] {
  return BANKS[difficulty];
}
