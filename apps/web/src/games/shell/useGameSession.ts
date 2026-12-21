'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';
import {
  createGameShell,
  recordActivity,
  storageGetJSON,
  storageRemove,
  storageSetJSON,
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
  /** Hash of the config: a save from another variant/difficulty is ignored. */
  cfg: string;
  state: string;
  moves: number;
  elapsedMs: number;
  status: ShellStatus;
}

export interface GameSessionOptions<Config, State, Move> {
  engine: GameEngine<Config, State, Move>;
  config: Config;
  /** Route registry id of the page (also the storage key), e.g. "game-klondike". */
  gameId: string;
  difficulty?: Difficulty;
}

const saveKey = (gameId: string): string => `game:${gameId}`;
const resultKey = (gameId: string): string => `result:${gameId}`;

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
 *  - progress is saved to localStorage after every move (core storage helpers, "mindorio:" prefix),
 *  - winning records the result + today's streak.
 *
 * The first render (server and client) is a fixed-seed idle game so static HTML and hydration agree;
 * a saved game is restored right after mount.
 */
export function useGameSession<Config, State, Move>({
  engine,
  config,
  gameId,
  difficulty,
}: GameSessionOptions<Config, State, Move>) {
  const cfgKey = useMemo(() => JSON.stringify(config), [config]);
  const [shell] = useState(() => createGameShell<State>(engine.create(config, 0)));
  const seedRef = useRef<Seed>(0);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState<Move | null>(null);

  const present = useStore(shell, (s) => s.present);
  const status = useStore(shell, (s) => s.status);
  const moves = useStore(shell, (s) => s.moves);
  const elapsedMs = useStore(shell, (s) => s.elapsedMs);
  const canUndo = useStore(shell, (s) => s.past.length > 0);

  const clearSave = useCallback(() => storageRemove(saveKey(gameId)), [gameId]);

  // Restore a saved game once, after mount.
  useEffect(() => {
    const saved = storageGetJSON<unknown>(saveKey(gameId), null);
    if (isSavedGame(saved) && saved.cfg === cfgKey) {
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
      } catch {
        clearSave(); // corrupt save: start clean
      }
    }
    setReady(true);
  }, [engine, shell, gameId, cfgKey, clearSave]);

  // Save progress after every change (never before the restore ran, never once won).
  useEffect(() => {
    if (!ready) return;
    return shell.subscribe((s) => {
      if (s.status === 'won' || (s.moves === 0 && s.status === 'idle')) return;
      const save: SavedGame = {
        v: 1,
        seed: seedRef.current,
        cfg: cfgKey,
        state: engine.serialize(s.present),
        moves: s.moves,
        elapsedMs: s.elapsedMs,
        status: s.status,
      };
      storageSetJSON(saveKey(gameId), save);
    });
  }, [ready, shell, engine, gameId, cfgKey]);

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

  const newGame = useCallback(() => {
    const seed = freshSeed();
    seedRef.current = seed;
    clearSave();
    setHint(null);
    shell.getState().reset(engine.create(config, seed));
  }, [engine, config, shell, clearSave]);

  const play = useCallback(
    (move: Move): boolean => {
      const s = shell.getState();
      if (s.status === 'won' || !engine.isValidMove(s.present, move)) return false;
      if (s.status === 'paused') s.resume();
      const next = engine.apply(s.present, move);
      shell.getState().commit(next, engine.score(next) - engine.score(s.present));
      setHint(null);
      if (engine.isWon(next)) {
        const after = shell.getState();
        after.win();
        const result: ResultSummary = {
          gameId,
          engine: engine.id satisfies EngineId,
          won: true,
          score: engine.score(next),
          moves: after.moves,
          durationMs: shell.getState().elapsedMs,
          seed: seedRef.current,
          ...(difficulty ? { difficulty } : {}),
          finishedAt: new Date().toISOString(),
        };
        storageSetJSON(resultKey(gameId), result);
        recordActivity();
        clearSave();
      }
      return true;
    },
    [engine, shell, gameId, difficulty, clearSave],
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
    newGame,
    play,
    undo,
    showHint,
    togglePause,
  };
}

export type GameSession<State, Move> = ReturnType<typeof useGameSession<unknown, State, Move>>;
