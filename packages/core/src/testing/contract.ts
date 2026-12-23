import { createRng } from '../rng';
import { IllegalMoveError, type GameEngine, type Seed } from '../types';

export interface ContractOptions<Config, State, Move> {
  engine: GameEngine<Config, State, Move>;
  config: Config;
  /** Seeds used for the determinism / immutability / serialisation checks. */
  seeds?: Seed[];
  /** Number of random games to play (default 200). */
  games?: number;
  /** Safety cap per random game (default 2000 moves). */
  maxMoves?: number;
  /**
   * Set to true when random moves can go on forever (Klondike has unlimited passes through the
   * stock). A game that reaches `maxMoves` is then simply stopped and is not a violation.
   */
  canGoOnForever?: boolean;
  /** An obviously invalid move, to check `apply` throws `IllegalMoveError` (skip when none exists). */
  invalidMove?: Move;
}

export interface SimulationReport {
  games: number;
  won: number;
  lost: number;
  /** Ended with no legal moves, or hit `maxMoves`, without a win/loss flag. */
  stuck: number;
  totalMoves: number;
  maxMovesInAGame: number;
}

export interface ContractResult {
  /** Empty when the engine honours the contract. Each entry is a readable violation. */
  violations: string[];
  report: SimulationReport;
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
  }
  return value;
}

/**
 * Generic contract checker — call it from every engine's Vitest suite:
 *
 *   const { violations, report } = checkEngineContract({ engine, config, seeds: [1, 2, 'x'] });
 *   expect(violations).toEqual([]);
 *
 * Checks: determinism, immutability (states are deep-frozen), illegal moves throw, serialize/deserialize
 * round-trip, score finiteness, hint validity, and a "simulate N random games" run that must never throw,
 * never make an invalid move legal, and always terminate. Pure: uses `createRng`, never Math.random.
 */
export function checkEngineContract<Config, State, Move>(
  opts: ContractOptions<Config, State, Move>,
): ContractResult {
  const { engine, config } = opts;
  const seeds = opts.seeds ?? [0, 1, 2, 42, 'mindorio', 20270101];
  const games = opts.games ?? 200;
  const maxMoves = opts.maxMoves ?? 2000;
  const violations: string[] = [];
  const fail = (msg: string): void => {
    if (violations.length < 50) violations.push(msg);
  };
  const guard = <T>(label: string, fn: () => T): T | undefined => {
    try {
      return fn();
    } catch (e) {
      fail(`${label} threw: ${e instanceof Error ? e.message : String(e)}`);
      return undefined;
    }
  };

  // --- per-seed checks -------------------------------------------------------------------
  for (const seed of seeds) {
    const a = guard(`create(seed=${String(seed)})`, () => engine.create(config, seed));
    const b = guard(`create(seed=${String(seed)}) #2`, () => engine.create(config, seed));
    if (a === undefined || b === undefined) continue;

    if (engine.serialize(a) !== engine.serialize(b))
      fail(`create() is not deterministic for seed ${String(seed)}`);

    const json = engine.serialize(a);
    const back = guard('deserialize(serialize(state))', () => engine.deserialize(json));
    if (back !== undefined && engine.serialize(back) !== json)
      fail('serialize/deserialize does not round-trip');
    if (typeof json !== 'string') fail('serialize() must return a string');

    if (!Number.isFinite(engine.score(a))) fail('score() must be a finite number');

    if (opts.invalidMove !== undefined) {
      if (engine.isValidMove(a, opts.invalidMove))
        fail('the supplied invalidMove is reported valid');
      else {
        try {
          engine.apply(a, opts.invalidMove);
          fail('apply() must throw IllegalMoveError for an invalid move');
        } catch (e) {
          if (!(e instanceof IllegalMoveError))
            fail(`apply() threw ${String(e)} instead of IllegalMoveError`);
        }
      }
    }

    guard('deserialize(garbage)', () => {
      try {
        engine.deserialize('{not json');
      } catch {
        return;
      }
      fail('deserialize() must throw on corrupt input');
    });
  }

  // --- simulate N random games -----------------------------------------------------------
  const report: SimulationReport = {
    games: 0,
    won: 0,
    lost: 0,
    stuck: 0,
    totalMoves: 0,
    maxMovesInAGame: 0,
  };

  for (let g = 0; g < games; g += 1) {
    const rng = createRng(
      `contract|${String(opts.seeds?.[g % (opts.seeds?.length ?? 1)] ?? 0)}|${g}`,
    );
    const seed: Seed = g;
    const created = guard(`game ${g}: create`, () => engine.create(config, seed));
    if (created === undefined) break;
    let state: State = created;
    report.games += 1;
    let moves = 0;

    for (; moves < maxMoves; moves += 1) {
      if (engine.isWon(state)) break;
      if (engine.isLost?.(state) === true) break;
      const legal = engine.legalMoves?.(state) ?? [];
      if (legal.length === 0) break;

      for (const m of legal) {
        if (!engine.isValidMove(state, m)) {
          fail(`game ${g}: legalMoves() contains a move that isValidMove() rejects`);
          break;
        }
      }
      const hint = engine.hint?.(state);
      if (hint !== undefined && hint !== null && !engine.isValidMove(state, hint)) {
        fail(`game ${g}: hint() returned an invalid move`);
      }

      const move = rng.pick(legal);
      const frozen = deepFreeze(state);
      const before = engine.serialize(frozen);
      const next = guard(`game ${g} move ${moves}: apply`, () => engine.apply(frozen, move));
      if (next === undefined) break;
      if (engine.serialize(frozen) !== before) fail(`game ${g}: apply() mutated its input state`);
      if (next === frozen)
        fail(`game ${g}: apply() returned the same object (must return a new state)`);
      if (!Number.isFinite(engine.score(next))) fail(`game ${g}: score() not finite`);
      state = next;
    }

    report.totalMoves += moves;
    report.maxMovesInAGame = Math.max(report.maxMovesInAGame, moves);
    if (engine.isWon(state)) report.won += 1;
    else if (engine.isLost?.(state) === true) report.lost += 1;
    else {
      report.stuck += 1;
      if (moves >= maxMoves && !opts.canGoOnForever)
        fail(`game ${g}: did not finish within ${maxMoves} moves (infinite game?)`);
    }
  }

  return { violations, report };
}
