'use client';

import { useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  hintMove,
  wordFoundBy,
  wordsearchEngine,
  type WordSearchConfig,
  type WordSearchSettings,
} from '@mindorio/engine-wordsearch';
import type { WordLists } from '@mindorio/engine-wordsearch/words';
import { Button, Panel } from '@mindorio/ui';
import { arrowStep, moveCursor } from '../boardKeys';
import { GameFrame, Stat } from '../shell/GameFrame';
import type { GameLabels } from '../shell/types';
import { useGameSession } from '../shell/useGameSession';
import { GameOptions } from './GameOptions';
import type { WordSearchLabels } from './labels';
import { PrintSheet } from './PrintSheet';
import { snapToLine } from './snapToLine';
import { WordGrid, type MarkedLine } from './WordGrid';
import { WordList, wordName } from './WordList';

/**
 * The word search screen. The engine decides what is a word; this component turns drags, taps and
 * keys into lines: drag over the letters, or choose the first and then the last letter.
 */
export function WordSearchIsland({
  gameId,
  config,
  lists,
  largeLetters,
  labels,
  text,
}: {
  gameId: string;
  config: WordSearchConfig;
  /** The words of all themes in the language of the page. */
  lists: WordLists;
  largeLetters: boolean;
  labels: GameLabels;
  text: WordSearchLabels;
}) {
  const session = useGameSession({
    engine: wordsearchEngine,
    config,
    // Not the theme or level: the player may change them, and the saved state holds them.
    saveSettings: { language: config.language },
    gameId,
  });
  const [line, setLine] = useState<MarkedLine | null>(null);
  const [cursor, setCursor] = useState(0);
  const [message, setMessage] = useState('');
  const { state } = session;
  const { settings, size, words } = state;
  const nameOf = (word: string): string => wordName(word, settings.language);

  function finishLine({ from, to }: MarkedLine): void {
    setLine(null);
    setCursor(to);
    if (from === to) {
      setMessage('');
      return;
    }
    const word = wordFoundBy(state, { kind: 'select', from, to });
    if (word) session.play({ kind: 'select', from, to });
    setMessage(word ? text.foundWord.replace('{word}', nameOf(word.text)) : text.noWord);
  }

  /** A tap or Enter: the first one chooses the first letter, the second one the last letter. */
  function chooseCell(cell: number): void {
    if (line) {
      finishLine({ from: line.from, to: snapToLine(line.from, cell, size) });
      return;
    }
    setCursor(cell);
    setLine({ from: cell, to: cell });
    setMessage(text.firstLetter.replace('{letter}', state.letters[cell] ?? ''));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const step = arrowStep(event.key);
    if (step) {
      event.preventDefault();
      const next = moveCursor(cursor, step[0], step[1], size);
      setCursor(next);
      if (line) setLine({ from: line.from, to: snapToLine(line.from, next, size) });
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      chooseCell(cursor);
      return;
    }
    if (event.key === 'Escape') clearLine();
  }

  function clearLine(): void {
    setLine(null);
    setMessage('');
  }

  function newGame(change: Partial<WordSearchSettings> = {}): void {
    clearLine();
    // The next grid may be smaller.
    setCursor(0);
    const next = { ...settings, ...change };
    session.newGame({ ...next, words: lists[next.theme] });
  }

  function changeOption(change: Partial<WordSearchSettings>): void {
    const inProgress = session.moves > 0 && !session.won;
    if (inProgress && !window.confirm(text.confirmNew)) return;
    newGame(change);
  }

  function showHint(): void {
    clearLine();
    session.showHint();
    const move = hintMove(state);
    const word = move && wordFoundBy(state, move);
    if (word) setMessage(text.hint.replace('{word}', nameOf(word.text)));
  }

  function undo(): void {
    clearLine();
    session.undo();
  }

  const printButton = (
    <Button data-print onClick={() => window.print()}>
      {text.print}
    </Button>
  );
  const foundCount = words.filter((word) => word.found).length;

  return (
    <>
      <GameFrame
        session={{ ...session, newGame: () => newGame(), undo }}
        labels={labels}
        onHint={showHint}
        // Every move finds one word, so "Found" already counts the moves.
        hideMoves
        stats={
          <Stat name="found" label={text.found}>
            {foundCount}/{words.length}
          </Stat>
        }
        // Everyone gets the same daily game, so its settings cannot be changed.
        options={
          <div className="flex flex-col items-center gap-3">
            {session.isDaily ? null : (
              <GameOptions settings={settings} labels={text} onChoose={changeOption} />
            )}
            <div className="xl:hidden">{printButton}</div>
          </div>
        }
        side={
          <Panel className="flex flex-col gap-3 px-3 py-1.5 sm:p-4">
            <WordList state={state} message={message} labels={text} />
            <div className="hidden xl:grid">{printButton}</div>
          </Panel>
        }
        // A little wider on phones, so that 12 cells have room for a finger.
        boardClassName="-mx-2 sm:mx-0"
      >
        <WordGrid
          state={state}
          line={line}
          cursor={cursor}
          hintCell={session.hint?.from ?? null}
          largeLetters={largeLetters}
          labels={text}
          onTap={chooseCell}
          onDrag={setLine}
          onDragEnd={finishLine}
          onKeyDown={onKeyDown}
        />
      </GameFrame>
      <p className="hidden text-sm text-muted sm:block">{text.howTo}</p>
      {session.ready
        ? createPortal(
            <PrintSheet state={state} largeLetters={largeLetters} labels={text} />,
            document.body,
          )
        : null}
    </>
  );
}
