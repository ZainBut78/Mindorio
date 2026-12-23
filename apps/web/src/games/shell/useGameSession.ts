'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import {
  createGameShell,
  dailyChallenge,
  recordActivity,
  storageGetJSON,
  storageRemove,
  storageSetJSON,
  STORAGE_PREFIX,
  STREAK_KEY,
  type DailyChallenge,
  type Difficulty,
  type EngineId,
  type GameEngine,
  type ResultSummary,
  type Seed,
  type ShellStatus,
} from '@mindorio/core';

/** Saved game, one per page id. Versioned so a format change simply discards old saves. */
interface SavedGame {
  v: 1;
  seed: Seed;
  /** The game's settings as JSON: a save from another variant/difficulty is ignored. */
  cfg: string;
  state: string;
  moves: number;
  elapsedMs: number;
  status: ShellStatus;
}

export interface GameSessionOptions<Config, State, Move> {
  engine: GameEngine<Config, State, Move>;
  config: Config;
  /** The part of the config that goes into the save. Needed when the config holds a big puzzle bank. */
  saveSettings?: unknown;
  /** Route registry id of the page (also the storage key), e.g. "game-klondike". */
  gameId: string;
  difficulty?: Difficulty;
}

/** The daily game has its own keys, so it never replaces the normal game. */
const saveKey = (gameId: string, daily: boolean): string =>
  daily ? `game:${gameId}:daily` : `game:${gameId}`;
const resultKey = (gameId: string, daily: boolean): string =>
  daily ? `result:${gameId}:daily` : `result:${gameId}`;

/** True when the page was opened with "?daily=1". */
const isDailyPage = (): boolean => new URLSearchParams(window.location.search).get('daily') === '1';

/** A fresh non-deterministic seed (browser only; engines themselves never touch randomness sources). */
function freshSeed(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] ?? 1;
}

function isSavedGame(x: unknown): x is SavedGame {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    o['v'] === 1 &&
    (typeof o['seed'] === 'number' || typeof o['seed'] === 'string') &&
    typeof o['cfg'] === 'string' &&
    typeof o['state'] === 'string' &&
    typeof o['moves'] === 'number' &&
    typeof o['elapsedMs'] === 'number' &&
    typeof o['status'] === 'string'
  );
}

/**
 * The reference binding between a `GameEngine` and the UI. Every game island uses it:
 *  - state lives in the core zustand shell (timer, undo/redo, moves),
 *  - progress is saved to localStorage after every move and when the tab is hidden or closed,
 *  - a finished game (won or lost) records its result, stops the clock and counts for today's streak.
 *
 * The first render (server and client) is a fixed-seed idle game so static HTML and hydration agree.
 * After mount, a saved game is restored, or a new random game starts when there is no usable save.
 * On a page opened with "?daily=1" the game is today's daily challenge: the same deal for everyone.
 */
export function useGameSession<Config, State, Move>({
  engine,
  config,
  saveSettings = config,
  gameId,
  difficulty,
}: GameSessionOptions<Config, State, Move>) {
  const cfgKey = JSON.stringify(saveSettings);
  const [shell] = useState(() => createGameShell<State>(engine.create(config, 0)));
  const seedRef = useRef<Seed>(0);
  const [ready, setReady] = useState(false);
  /** Today's challenge on a "?daily=1" page, otherwise null. Known only after mount. */
  const [daily, setDaily] = useState<DailyChallenge | null>(null);
  const [hint, setHint] = useState<Move | null>(null);

  const present = useStore(shell, (s) => s.present);
  const status = useStore(shell, (s) => s.status);
  const moves = useStore(shell, (s) => s.moves);
  const elapsedMs = useStore(shell, (s) => s.elapsedMs);
  const canUndo = useStore(shell, (s) => s.past.length > 0);

  const startGame = useCallback(
    (gameConfig: Config, seed: Seed) => {
      seedRef.current = seed;
      setHint(null);
      shell.getState().reset(engine.create(gameConfig, seed));
    },
    [engine, shell],
  );

  const clearSave = useCallback(
    () => storageRemove(saveKey(gameId, daily !== null)),
    [gameId, daily],
  );

  /**
   * A new random game. On a daily page it deals today's game again from the start.
   * `gameConfig` is for games where the player can change the settings (draw 1 or 3 in Klondike).
   */
  const newGame = useCallback(
    (gameConfig: Config = config) => {
      clearSave();
      startGame(gameConfig, daily?.seed ?? freshSeed());
    },
    [clearSave, startGame, config, daily],
  );

  /** Puts a saved game back into the shell. Returns false when the save cannot be used. */
  const restoreSaved = useCallback(
    (saved: SavedGame): boolean => {
      try {
        const state = engine.deserialize(saved.state);
        seedRef.current = saved.seed;
        shell.getState().hydrate({
          present: state,
          moves: saved.moves,
          score: engine.score(state),
          elapsedMs: saved.elapsedMs,
          status: saved.status,
        });
        return true;
      } catch {
        return false;
      }
    },
    [engine, shell],
  );

  // After mount: restore the saved game, or start a random one when there is no usable save.
  // Runs once: a parent re-render must never reset a game in progress.
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const today = isDailyPage() ? dailyChallenge(gameId) : null;
    const saved = storageGetJSON<unknown>(saveKey(gameId, today !== null), null);
    const usable =
      isSavedGame(saved) &&
      saved.cfg === cfgKey &&
      // Yesterday's daily game has another seed, so it is not continued today.
      (today === null || saved.seed === today.seed) &&
      restoreSaved(saved);
    if (!usable) startGame(config, today?.seed ?? freshSeed());
    setDaily(today);
    setReady(true);
  }, [gameId, config, cfgKey, restoreSaved, startGame]);

  /** Writes the game to storage. An untouched or finished game is never saved. */
  const saveGame = useCallback(() => {
    const s = shell.getState();
    const finished = s.status === 'won' || engine.isLost?.(s.present) === true;
    if (finished || (s.moves === 0 && s.status === 'idle')) return;
    const save: SavedGame = {
      v: 1,
      seed: seedRef.current,
      cfg: cfgKey,
      state: engine.serialize(s.present),
      moves: s.moves,
      elapsedMs: s.elapsedMs,
      status: s.status,
    };
    storageSetJSON(saveKey(gameId, daily !== null), save);
  }, [shell, engine, gameId, cfgKey, daily]);

  // Save after each move, and when the tab is hidden or closed so the clock is kept too.
  // Clock ticks do not save: they come 4 times a second. Never saves before the restore ran.
  useEffect(() => {
    if (!ready) return;
    const stopWatchingMoves = shell.subscribe((now, before) => {
      if (now.moves !== before.moves) saveGame();
    });
    const onHide = (): void => {
      if (document.hidden) saveGame();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', saveGame);
    return () => {
      stopWatchingMoves();
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', saveGame);
    };
  }, [ready, shell, saveGame]);

  // Clock: tick while running; pause automatically when the tab is hidden.
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => shell.getState().tick(), 250);
    const onHide = (): void => {
      if (document.hidden) shell.getState().pause();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [status, shell]);

  /** Ends the game: stops the clock, stores the result, and clears the save. */
  const finishGame = useCallback(
    (won: boolean) => {
      const after = shell.getState();
      if (won) after.win();
      else after.pause();
      const result: ResultSummary = {
        gameId,
        engine: engine.id satisfies EngineId,
        won,
        score: engine.score(after.present),
        moves: after.moves,
        durationMs: after.elapsedMs,
        seed: seedRef.current,
        ...(difficulty ? { difficulty } : {}),
        ...(daily ? { daily: daily.date } : {}),
        finishedAt: new Date().toISOString(),
      };
      storageSetJSON(resultKey(gameId, daily !== null), result);
      // Any finished game counts toward the daily streak, won or lost.
      recordActivity();
      // Browsers send this event only to other tabs. The streak panel on this page needs it too.
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_PREFIX + STREAK_KEY }));
      clearSave();
    },
    [engine, shell, gameId, difficulty, daily, clearSave],
  );

  const play = useCallback(
    (move: Move): boolean => {
      const s = shell.getState();
      if (s.status === 'won' || engine.isLost?.(s.present) === true) return false;
      if (!engine.isValidMove(s.present, move)) return false;
      if (s.status === 'paused') s.resume();
      const next = engine.apply(s.present, move);
      shell.getState().commit(next, engine.score(next) - engine.score(s.present));
      setHint(null);
      if (engine.isWon(next)) finishGame(true);
      else if (engine.isLost?.(next) === true) finishGame(false);
      return true;
    },
    [engine, shell, finishGame],
  );

  const undo = useCallback(() => {
    if (shell.getState().undo()) setHint(null);
  }, [shell]);

  const showHint = useCallback(() => {
    const move = engine.hint?.(shell.getState().present) ?? null;
    setHint(move);
  }, [engine, shell]);

  const togglePause = useCallback(() => {
    const s = shell.getState();
    if (s.status === 'running') s.pause();
    else if (s.status === 'paused') s.resume();
  }, [shell]);

  return {
    state: present,
    status,
    moves,
    elapsedMs,
    score: engine.score(present),
    won: status === 'won',
    lost: status !== 'won' && engine.isLost?.(present) === true,
    canUndo,
    canHint: engine.hint !== undefined,
    hint,
    ready,
    isDaily: daily !== null,
    newGame,
    play,
    undo,
    showHint,
    togglePause,
  };
}

/** What GameFrame needs from a session. It never passes settings to `newGame`. */
export type GameSession<State, Move> = Omit<
  ReturnType<typeof useGameSession<unknown, State, Move>>,
  'newGame'
> & { newGame: () => void };
