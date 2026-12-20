import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createEventBus,
  createGameShell,
  createRng,
  dailySeed,
  dateKey,
  storageGet,
  storageGetJSON,
  storageSet,
  storageSetJSON,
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
