import { startingState } from './start';
import type { Card, Pile, SolitaireConfig, SolitaireState, Suit } from './types';

/** Small helpers for the tests: they build a table from short text, so a test is easy to read. */
export const KLONDIKE: SolitaireConfig = { variant: 'klondike', drawCount: 1, suits: 4 };
export const KLONDIKE_3: SolitaireConfig = { ...KLONDIKE, drawCount: 3 };
export const SPIDER_1: SolitaireConfig = { variant: 'spider', drawCount: 1, suits: 1 };
export const SPIDER_2: SolitaireConfig = { ...SPIDER_1, suits: 2 };
export const SPIDER_4: SolitaireConfig = { ...SPIDER_1, suits: 4 };

export const ALL_CONFIGS: [string, SolitaireConfig][] = [
  ['Klondike draw 1', KLONDIKE],
  ['Klondike draw 3', KLONDIKE_3],
  ['Spider 1 suit', SPIDER_1],
  ['Spider 2 suits', SPIDER_2],
  ['Spider 4 suits', SPIDER_4],
];

/** "S12" is the queen of spades face up. "-S12" is the same card face down. */
function card(text: string): Card {
  const faceUp = !text.startsWith('-');
  const name = text.replace('-', '');
  return { suit: name[0] as Suit, rank: Number(name.slice(1)), faceUp };
}

/** "H5 S4" is a pile with the four of spades on top. */
export const cards = (text: string): Card[] => text.split(' ').filter(Boolean).map(card);

export const pileText = (pile: Pile | undefined): string =>
  (pile?.cards ?? []).map((c) => `${c.faceUp ? '' : '-'}${c.suit}${c.rank}`).join(' ');

/** Pile numbers of each kind, for example `pilesOf(state, 'column')[0]` is the first column. */
export const pilesOf = (state: SolitaireState, kind: Pile['kind']): number[] =>
  state.piles.flatMap((pile, index) => (pile.kind === kind ? [index] : []));

/** A table with only the given cards. Keys are the kind and number of a pile, like "column1". */
export function table(config: SolitaireConfig, piles: Record<string, string>): SolitaireState {
  const start = startingState(config, 'table');
  const seen: Record<string, number> = {};
  const filled = start.piles.map((pile): Pile => {
    seen[pile.kind] = (seen[pile.kind] ?? 0) + 1;
    return { ...pile, cards: cards(piles[`${pile.kind}${seen[pile.kind]}`] ?? '') };
  });
  return { ...start, piles: filled };
}

/** The pile number of "column1", "foundation2", "stock1" and so on. */
export function pileNumber(state: SolitaireState, name: string): number {
  const [, kind, nth] = /^([a-z]+)(\d+)$/.exec(name) ?? [];
  return pilesOf(state, kind as Pile['kind'])[Number(nth) - 1] ?? -1;
}

/** Every card of the game as a sorted list of names, without looking at which side is up. */
export const allCardNames = (piles: readonly Pile[]): string[] =>
  piles.flatMap((pile) => pile.cards.map((c) => `${c.suit}${c.rank}`)).sort();
