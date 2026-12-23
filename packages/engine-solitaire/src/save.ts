import type { Card, Pile, SolitaireConfig, SolitaireState } from './types';
import { rulesOf, VARIANT_NAMES } from './variants';

export function serializeState(state: SolitaireState): string {
  return JSON.stringify(state);
}

/** Reads a saved game. Throws when the text is not a valid game, so a broken save is never used. */
export function deserializeState(json: string): SolitaireState {
  const raw: unknown = JSON.parse(json);
  if (!isSolitaireState(raw)) throw new TypeError('solitaire: bad save');
  return raw;
}

type Saved = Record<string, unknown>;
const isObject = (value: unknown): value is Saved => typeof value === 'object' && value !== null;

function isConfig(value: unknown): value is SolitaireConfig {
  if (!isObject(value)) return false;
  return (
    VARIANT_NAMES.some((name) => name === value['variant']) &&
    [1, 3].some((count) => count === value['drawCount']) &&
    [1, 2, 4].some((count) => count === value['suits'])
  );
}

const cardNames = (cards: readonly Card[]): string =>
  cards
    .map((card) => `${card.suit}${card.rank}`)
    .sort()
    .join();

/** The same piles as a new game has, and together they hold exactly the cards of the deck. */
function hasValidPiles(value: unknown, config: SolitaireConfig): value is Pile[] {
  if (!Array.isArray(value)) return false;
  const piles = value as unknown[];
  if (!piles.every((pile) => isObject(pile) && Array.isArray(pile['cards']))) return false;
  const saved = piles as Pile[];
  const cards = saved.flatMap((pile) => pile.cards);
  if (!cards.every((card) => isObject(card) && typeof card.faceUp === 'boolean')) return false;

  const rules = rulesOf(config);
  const deck = rules.createDeck(config);
  const layout = (list: readonly Pile[]): string =>
    list.map((pile) => `${pile.kind}${pile.suit ?? ''}`).join();
  return layout(saved) === layout(rules.deal(deck)) && cardNames(cards) === cardNames(deck);
}

function isSolitaireState(value: unknown): value is SolitaireState {
  if (!isObject(value) || !isConfig(value['config'])) return false;
  if (typeof value['seed'] !== 'number' && typeof value['seed'] !== 'string') return false;
  return Number.isFinite(value['score']) && hasValidPiles(value['piles'], value['config']);
}
