'use client';

import dynamic from 'next/dynamic';

// Every game is its own download. Without this, each page loads the code of all games.
export const LinesIsland = dynamic(() =>
  import('./lines/LinesIsland').then((file) => file.LinesIsland),
);
export const SolitaireIsland = dynamic(() =>
  import('./solitaire/SolitaireIsland').then((file) => file.SolitaireIsland),
);
export const SudokuIsland = dynamic(() =>
  import('./sudoku/SudokuIsland').then((file) => file.SudokuIsland),
);
export const WordSearchIsland = dynamic(() =>
  import('./wordsearch/WordSearchIsland').then((file) => file.WordSearchIsland),
);
export const TypingIsland = dynamic(() =>
  import('./typing/TypingIsland').then((file) => file.TypingIsland),
);
export const LessonsIsland = dynamic(() =>
  import('./typing/LessonsIsland').then((file) => file.LessonsIsland),
);
