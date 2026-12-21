import { uniformInt } from 'pure-rand/distribution/uniformInt';
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus';

import type { Seed } from './types';

/** FNV-1a (32-bit) — turns any string seed into a stable 32-bit integer. */
export function hashSeed(seed: Seed): number {
  if (typeof seed === 'number') return seed | 0;
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h | 0;
}

export interface Rng {
  /** Integer in [min, max], both inclusive. */
  int(min: number, max: number): number;
  /** Float in [0, 1). */
  float(): number;
  /** Random element of a non-empty array. */
  pick<T>(items: readonly T[]): T;
  /** New shuffled copy (Fisher–Yates); the input is not modified. */
  shuffle<T>(items: readonly T[]): T[];
  /** Independent generator derived from this one (useful for sub-systems). */
  fork(): Rng;
}

/** Seeded, deterministic RNG (pure-rand xoroshiro128+). Same seed → same sequence. */
export function createRng(seed: Seed): Rng {
  const gen = xoroshiro128plus(hashSeed(seed));
  const int = (min: number, max: number): number => uniformInt(gen, min, max);
  const rng: Rng = {
    int,
    float: () => int(0, 0x7fffffff) / 0x80000000,
    pick: <T>(items: readonly T[]): T => {
      if (items.length === 0) throw new RangeError('pick() needs a non-empty array');
      return items[int(0, items.length - 1)] as T;
    },
    shuffle: <T>(items: readonly T[]): T[] => {
      const out = items.slice();
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = int(0, i);
        [out[i], out[j]] = [out[j] as T, out[i] as T];
      }
      return out;
    },
    fork: () => createRng(int(-0x80000000, 0x7fffffff)),
  };
  return rng;
}
