import { createStore, type StoreApi } from 'zustand/vanilla';

export type ShellStatus = 'idle' | 'running' | 'paused' | 'won';

/**
 * Generic, engine-agnostic game shell: timer, pause, moves, score and an undo/redo stack
 * over an arbitrary serialisable game state `S`. No timers are created here — the UI calls
 * `tick()` from requestAnimationFrame / setInterval, which keeps the shell deterministic and testable.
 */
export interface GameShellState<S> {
  status: ShellStatus;
  present: S;
  past: S[];
  future: S[];
  moves: number;
  score: number;
  elapsedMs: number;
  /** Timestamp (ms) of the last tick while running, otherwise null. */
  lastTickAt: number | null;
}

export interface GameShellActions<S> {
  start(): void;
  pause(): void;
  resume(): void;
  /** Advance the clock. Safe to call at any frequency; ignored unless running. */
  tick(): void;
  /** Commit a new state as one move (pushes the previous state on the undo stack). */
  commit(next: S, scoreDelta?: number): void;
  undo(): boolean;
  redo(): boolean;
  win(): void;
  /** Restore a saved game (state, counters, clock). Undo history is not persisted. */
  hydrate(saved: ShellSnapshot<S>): void;
  reset(initial: S): void;
}

/** The persistable part of the shell. */
export interface ShellSnapshot<S> {
  present: S;
  moves: number;
  score: number;
  elapsedMs: number;
  status: ShellStatus;
}

export type GameShell<S> = StoreApi<GameShellState<S> & GameShellActions<S>>;

export interface GameShellOptions {
  /** Injectable clock (ms) for tests. Defaults to Date.now. */
  now?: () => number;
  /** Max undo depth (default 500). */
  maxUndo?: number;
}

export function createGameShell<S>(initial: S, options: GameShellOptions = {}): GameShell<S> {
  const now = options.now ?? Date.now;
  const maxUndo = options.maxUndo ?? 500;

  const fresh = (state: S): GameShellState<S> => ({
    status: 'idle',
    present: state,
    past: [],
    future: [],
    moves: 0,
    score: 0,
    elapsedMs: 0,
    lastTickAt: null,
  });

  return createStore<GameShellState<S> & GameShellActions<S>>()((set, get) => ({
    ...fresh(initial),

    start() {
      if (get().status === 'idle') set({ status: 'running', lastTickAt: now() });
    },
    pause() {
      get().tick();
      if (get().status === 'running') set({ status: 'paused', lastTickAt: null });
    },
    resume() {
      if (get().status === 'paused') set({ status: 'running', lastTickAt: now() });
    },
    tick() {
      const { status, lastTickAt, elapsedMs } = get();
      if (status !== 'running' || lastTickAt === null) return;
      const t = now();
      set({ elapsedMs: elapsedMs + Math.max(0, t - lastTickAt), lastTickAt: t });
    },
    commit(next, scoreDelta = 0) {
      const s = get();
      if (s.status === 'idle') s.start();
      if (get().status !== 'running') return;
      const past = [...s.past, s.present].slice(-maxUndo);
      set({ present: next, past, future: [], moves: s.moves + 1, score: s.score + scoreDelta });
    },
    undo() {
      const s = get();
      const prev = s.past[s.past.length - 1];
      if (prev === undefined || s.status === 'won') return false;
      set({
        present: prev,
        past: s.past.slice(0, -1),
        future: [s.present, ...s.future],
        moves: s.moves + 1, // undo counts as a move, as in classic solitaire
      });
      return true;
    },
    redo() {
      const s = get();
      const [next, ...rest] = s.future;
      if (next === undefined || s.status === 'won') return false;
      set({ present: next, past: [...s.past, s.present], future: rest, moves: s.moves + 1 });
      return true;
    },
    win() {
      get().tick();
      set({ status: 'won', lastTickAt: null });
    },
    hydrate(saved) {
      set({
        present: saved.present,
        past: [],
        future: [],
        moves: saved.moves,
        score: saved.score,
        elapsedMs: saved.elapsedMs,
        // A restored running game comes back paused: the player resumes when ready.
        status: saved.status === 'running' ? 'paused' : saved.status,
        lastTickAt: null,
      });
    },
    reset(state) {
      set(fresh(state));
    },
  }));
}
