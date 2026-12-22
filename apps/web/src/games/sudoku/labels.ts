import { getTranslations } from 'next-intl/server';
import type { Locale } from '@mindorio/core';

/** Text the Sudoku screen needs. Built on the server; `{placeholders}` are filled in on the client. */
export interface SudokuLabels {
  /** Template with {row}, {column} and {state} placeholders. */
  cell: string;
  empty: string;
  /** Template with {digit}. */
  clue: string;
  /** Template with {digit}. */
  wrong: string;
  /** Killer only: template with {sum}, added after the cell text. */
  cage: string;
  mistakes: string;
  notesOn: string;
  notesOff: string;
  erase: string;
  pad: string;
  refused: string;
  lost: string;
  howTo: string;
}

export async function getSudokuLabels(locale: Locale): Promise<SudokuLabels> {
  const t = await getTranslations({ locale, namespace: 'sudoku' });
  return {
    cell: t('cell'),
    empty: t('empty'),
    clue: t('clue'),
    wrong: t('wrong'),
    cage: t('cage'),
    mistakes: t('mistakes'),
    notesOn: t('notesOn'),
    notesOff: t('notesOff'),
    erase: t('erase'),
    pad: t('pad'),
    refused: t('refused'),
    lost: t('lost'),
    howTo: t('howTo'),
  };
}
