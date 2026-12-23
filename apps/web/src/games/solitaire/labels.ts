import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';
import type { Suit } from '@mindorio/engine-solitaire';

/** Text the Solitaire screen needs. Built on the server; `{placeholders}` are filled on the client. */
export interface SolitaireLabels {
  /** Template with {rank} and {suit}. */
  card: string;
  /** Names for the ranks that are not a number: 1, 11, 12 and 13. */
  ranks: Record<number, string>;
  suits: Record<Suit, string>;
  stock: string;
  waste: string;
  foundation: string;
  column: string;
  cell: string;
  /** Template with {count}. */
  cards: string;
  /** Template with {count}. */
  faceDown: string;
  empty: string;
  finishedRuns: string;
  finish: string;
  drawOptions: string;
  draw: Record<1 | 3, string>;
  suitOptions: string;
  suitCount: Record<1 | 2 | 4, string>;
  confirmNew: string;
  noHint: string;
  fillColumns: string;
  cannotMove: string;
  /** Template with {card}. */
  pickedUp: string;
  howTo: string;
}

export async function getSolitaireLabels(locale: Locale): Promise<SolitaireLabels> {
  const t = await getTranslations({ locale, namespace: 'solitaire' });
  return {
    card: t('card'),
    ranks: { 1: t('ace'), 11: t('jack'), 12: t('queen'), 13: t('king') },
    suits: { S: t('spades'), H: t('hearts'), D: t('diamonds'), C: t('clubs') },
    stock: t('stock'),
    waste: t('waste'),
    foundation: t('foundation'),
    column: t('column'),
    cell: t('cell'),
    cards: t('cards'),
    faceDown: t('faceDown'),
    empty: t('empty'),
    finishedRuns: t('finishedRuns'),
    finish: t('finish'),
    drawOptions: t('drawOptions'),
    draw: { 1: t('draw1'), 3: t('draw3') },
    suitOptions: t('suitOptions'),
    suitCount: { 1: t('suits1'), 2: t('suits2'), 4: t('suits4') },
    confirmNew: t('confirmNew'),
    noHint: t('noHint'),
    fillColumns: t('fillColumns'),
    cannotMove: t('cannotMove'),
    pickedUp: t('pickedUp'),
    howTo: t('howTo'),
  };
}
