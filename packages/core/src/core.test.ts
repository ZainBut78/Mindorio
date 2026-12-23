import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkEngineContract, counterEngine, type CounterMove } from './testing';
import {
  createEventBus,
  createGameShell,
  createRng,
  currentStreak,
  dailyChallenge,
  dailySeed,
  dateKey,
  recordActivity,
  streakAsOf,
  storageGet,
  storageGetJSON,
  storageSet,
  storageSetJSON,
  withActivity,
  type StreakData,
} from './index';

describe('seeded RNG', () => {
  it('gives the same sequence for the same seed', () => {
    const a = createRng('klondike-42');
    const b = createRng('klondike-42');
    const seqA = Array.from({ length: 50 }, () => a.int(0, 1000));
    const seqB = Array.from({ length: 50 }, () => b.int(0, 1000));
    expect(seqA).toEqual(seqB);
  });

  it('gives a different sequence for a different seed', () => {
    const a = Array.from(
      { length: 20 },
      (
        (r) => () =>
          r.int(0, 1_000_000)
      )(createRng(1)),
    );
    const b = Array.from(
      { length: 20 },
      (
        (r) => () =>
          r.int(0, 1_000_000)
      )(createRng(2)),
    );
    expect(a).not.toEqual(b);
  });

  it('shuffles deterministically without mutating the input', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const s1 = createRng(7).shuffle(input);
    const s2 = createRng(7).shuffle(input);
    expect(s1).toEqual(s2);
    expect([...s1].sort((x, y) => x - y)).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('keeps ints inside the inclusive range', () => {
    const rng = createRng('range');
    for (let i = 0; i < 500; i += 1) {
      const n = rng.int(3, 6);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(6);
    }
  });
});

describe('daily seed', () => {
  it('is stable for the same date and salt', () => {
    expect(dailySeed('2027-01-01', 'sudoku')).toBe(dailySeed('2027-01-01', 'sudoku'));
    expect(dailySeed(new Date('2027-01-01T05:00:00Z'), 'x')).toBe(
      dailySeed(new Date('2027-01-01T23:59:00Z'), 'x'),
    );
  });

  it('changes with the date and with the salt', () => {
    expect(dailySeed('2027-01-01', 'a')).not.toBe(dailySeed('2027-01-02', 'a'));
    expect(dailySeed('2027-01-01', 'a')).not.toBe(dailySeed('2027-01-01', 'b'));
  });

  it('formats date keys in UTC and rejects bad strings', () => {
    expect(dateKey(new Date('2027-01-01T00:00:00Z'))).toBe('2027-01-01');
    expect(() => dateKey('01/01/2027')).toThrow(RangeError);
  });
});

describe('storage helpers', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('survives a localStorage that throws on every call', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    vi.stubGlobal('localStorage', blocked);
    expect(() => storageSet('k', 'v')).not.toThrow();
    expect(storageSet('k2', 'v')).toBe(false);
    expect(() => storageGet('k')).not.toThrow();
    expect(storageGetJSON('missing', 5)).toBe(5);
  });

  it('survives a localStorage getter that throws (SecurityError)', () => {
    vi.stubGlobal('localStorage', undefined);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });
    expect(() => storageGet('x')).not.toThrow();
    expect(storageSet('x', '1')).toBe(false);
    expect(storageGet('x')).toBe('1'); // in-memory fallback
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  it('round-trips JSON and tolerates corrupt values', () => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    });
    expect(storageSetJSON('obj', { a: 1 })).toBe(true);
    expect(storageGetJSON('obj', null)).toEqual({ a: 1 });
    data.set('mindorio:bad', '{not json');
    expect(storageGetJSON('bad', 'fallback')).toBe('fallback');
  });
});

describe('game shell', () => {
  it('times only while running and supports undo/redo', () => {
    let t = 1000;
    const shell = createGameShell(0, { now: () => t });
    shell.getState().start();
    t += 500;
    shell.getState().tick();
    expect(shell.getState().elapsedMs).toBe(500);
    shell.getState().pause();
    t += 10_000;
    shell.getState().tick();
    expect(shell.getState().elapsedMs).toBe(500);
    shell.getState().resume();
    shell.getState().commit(1, 10);
    shell.getState().commit(2, 5);
    expect(shell.getState()).toMatchObject({ present: 2, moves: 2, score: 15 });
    expect(shell.getState().undo()).toBe(true);
    expect(shell.getState().present).toBe(1);
    expect(shell.getState().redo()).toBe(true);
    expect(shell.getState().present).toBe(2);
  });
});

describe('event bus', () => {
  it('delivers events and isolates failing listeners', () => {
    const bus = createEventBus();
    const seen: string[] = [];
    bus.on(() => {
      throw new Error('boom');
    });
    const off = bus.on((e) => seen.push(e.type));
    bus.emit({ type: 'hint', gameId: 'g' });
    off();
    bus.emit({ type: 'hint', gameId: 'g' });
    expect(seen).toEqual(['hint']);
  });
});

describe('daily challenge', () => {
  it('is the same for everyone on a date and differs per game', () => {
    const a = dailyChallenge('game-klondike', '2027-01-01');
    expect(a).toEqual(dailyChallenge('game-klondike', new Date('2027-01-01T13:00:00Z')));
    expect(a.seed).not.toBe(dailyChallenge('game-sudoku', '2027-01-01').seed);
    expect(a.date).toBe('2027-01-01');
  });
});

describe('streak', () => {
  const run = (days: string[]) =>
    days.reduce((d, day) => withActivity(d, day), { count: 0, last: null } as StreakData);

  it('counts consecutive days, ignores repeats, resets after a gap', () => {
    expect(run(['2027-01-01']).count).toBe(1);
    expect(run(['2027-01-01', '2027-01-01']).count).toBe(1);
    expect(run(['2027-01-01', '2027-01-02', '2027-01-03']).count).toBe(3);
    expect(run(['2027-01-01', '2027-01-02', '2027-01-05']).count).toBe(1);
    expect(run(['2026-12-31', '2027-01-01']).count).toBe(2); // across a year boundary
  });

  it('is 0 when never played or when the run is older than yesterday', () => {
    const d = run(['2027-01-01', '2027-01-02']);
    expect(streakAsOf({ count: 0, last: null }, '2027-01-02')).toBe(0);
    expect(streakAsOf(d, '2027-01-02')).toBe(2);
    expect(streakAsOf(d, '2027-01-03')).toBe(2); // still alive until the end of tomorrow
    expect(streakAsOf(d, '2027-01-04')).toBe(0);
  });

  it('persists through storage and ignores corrupt data', () => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    });
    expect(currentStreak('2027-01-01')).toBe(0);
    expect(recordActivity('2027-01-01')).toBe(1);
    expect(recordActivity('2027-01-02')).toBe(2);
    expect(currentStreak('2027-01-02')).toBe(2);
    data.set('mindorio:streak', '{"count":"x"}');
    expect(currentStreak('2027-01-02')).toBe(0);
    vi.unstubAllGlobals();
  });
});

describe('game shell hydrate', () => {
  it('restores a saved game and comes back paused', () => {
    const shell = createGameShell('a', { now: () => 0 });
    shell
      .getState()
      .hydrate({ present: 'z', moves: 7, score: 70, elapsedMs: 5000, status: 'running' });
    expect(shell.getState()).toMatchObject({
      present: 'z',
      moves: 7,
      score: 70,
      elapsedMs: 5000,
      status: 'paused',
    });
    expect(shell.getState().undo()).toBe(false);
  });
});

describe('engine contract harness (dummy counter engine)', () => {
  it('passes for a correct engine and simulates random games', () => {
    const { violations, report } = checkEngineContract({
      engine: counterEngine,
      config: {},
      invalidMove: { kind: 'nope' } as unknown as CounterMove,
    });
    expect(violations).toEqual([]);
    expect(report.games).toBe(200);
    expect(report.won).toBe(200);
  });

  it('reports a game without an end, unless the engine is allowed to go on forever', () => {
    const endless: typeof counterEngine = {
      ...counterEngine,
      apply: (state) => ({ ...state }),
    };
    const options = { engine: endless, config: {}, games: 3, maxMoves: 20 };
    expect(checkEngineContract(options).violations.join()).toMatch(/did not finish/);
    const allowed = checkEngineContract({ ...options, canGoOnForever: true });
    expect(allowed.violations).toEqual([]);
    expect(allowed.report.stuck).toBe(3);
  });

  it('catches mutation, non-determinism and a missing throw', () => {
    let n = 0;
    const bad: typeof counterEngine = {
      ...counterEngine,
      create: (c, s) => ({ ...counterEngine.create(c, s), target: 3 + (n++ % 2) }), // non-deterministic
      apply: (state) => {
        (state as { count: number }).count += 1; // mutation (also throws on frozen input)
        return state;
      },
    };
    const { violations } = checkEngineContract({ engine: bad, config: {}, games: 5 });
    expect(violations.join('\n')).toMatch(/not deterministic/);
    expect(violations.join('\n')).toMatch(/apply threw|mutated/);
  });
});
