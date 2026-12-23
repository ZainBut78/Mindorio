/** Keyboard layouts, for the picture on the screen and for the lessons. */
export const LAYOUTS = ['us', 'pl', 'tr-q', 'tr-f', 'it', 'pt-br'] as const;
export type Layout = (typeof LAYOUTS)[number];

/** Two texts of the same length: what each key writes alone, and together with Shift. */
interface KeyRow {
  readonly base: string;
  readonly shift: string;
}

interface Keyboard {
  /** Numbers, top row, home row, bottom row. */
  readonly rows: readonly [KeyRow, KeyRow, KeyRow, KeyRow];
  /** Letters that need AltGr, each with its key: "ąa" is AltGr and A. */
  readonly altGr?: string;
  /** Letters that need an accent key first, for example "á´a": the key ´ and then A. */
  readonly accents?: string;
}

// The number row and the bottom row have one more key on the left than the other rows. A US
// keyboard has no such key in the bottom row, so there it is a space and is not drawn.
const US_ROWS: Keyboard['rows'] = [
  { base: '`1234567890-=', shift: '~!@#$%^&*()_+' },
  { base: 'qwertyuiop[]\\', shift: 'QWERTYUIOP{}|' },
  { base: "asdfghjkl;'", shift: 'ASDFGHJKL:"' },
  { base: ' zxcvbnm,./', shift: ' ZXCVBNM<>?' },
];

export const KEYBOARDS: Record<Layout, Keyboard> = {
  us: { rows: US_ROWS },
  pl: { rows: US_ROWS, altGr: 'ąa ćc ęe łl ńn óo śs źx żz ĄA ĆC ĘE ŁL ŃN ÓO ŚS ŹX ŻZ' },
  'tr-q': {
    rows: [
      { base: '"1234567890*-', shift: "é!'^+%&/()=?_" },
      { base: 'qwertyuıopğü', shift: 'QWERTYUIOPĞÜ' },
      { base: 'asdfghjklşi,', shift: 'ASDFGHJKLŞİ;' },
      { base: '<zxcvbnmöç.', shift: '>ZXCVBNMÖÇ:' },
    ],
  },
  'tr-f': {
    rows: [
      { base: '+1234567890/-', shift: '*!"^$%&\'()=?_' },
      { base: 'fgğıodrnhpqw', shift: 'FGĞIODRNHPQW' },
      { base: 'uieaütkmlyşx', shift: 'UİEAÜTKMLYŞX' },
      { base: '<jövcçzsb.,', shift: '>JÖVCÇZSB:;' },
    ],
  },
  it: {
    rows: [
      { base: "\\1234567890'ì", shift: '|!"£$%&/()=?^' },
      { base: 'qwertyuiopè+', shift: 'QWERTYUIOPé*' },
      { base: 'asdfghjklòàù', shift: 'ASDFGHJKLç°§' },
      { base: '<zxcvbnm,.-', shift: '>ZXCVBNM;:_' },
    ],
  },
  'pt-br': {
    rows: [
      { base: "'1234567890-=", shift: '"!@#$%¨&*()_+' },
      { base: 'qwertyuiop´[', shift: 'QWERTYUIOP`{' },
      { base: 'asdfghjklç~]', shift: 'ASDFGHJKLÇ^}' },
      { base: '\\zxcvbnm,.;/', shift: '|ZXCVBNM<>:?' },
    ],
    accents:
      'á´a é´e í´i ó´o ú´u ã~a õ~o â^a ê^e ô^o à`a Á´A É´E Í´I Ó´O Ú´U Ã~A Õ~O Â^A Ê^E Ô^O À`A',
  },
};

export type Finger =
  | 'leftLittle'
  | 'leftRing'
  | 'leftMiddle'
  | 'leftIndex'
  | 'rightIndex'
  | 'rightMiddle'
  | 'rightRing'
  | 'rightLittle'
  | 'thumb';

/** The finger for each column, from Q to the right. The index fingers have two columns each. */
const FINGER_OF_COLUMN: readonly Finger[] = [
  'leftLittle',
  'leftRing',
  'leftMiddle',
  'leftIndex',
  'leftIndex',
  'rightIndex',
  'rightIndex',
  'rightMiddle',
  'rightRing',
];

function fingerFor(rowIndex: number, keyIndex: number): Finger {
  const hasExtraKey = rowIndex === 0 || rowIndex === 3;
  const column = hasExtraKey ? Math.max(0, keyIndex - 1) : keyIndex;
  // All keys on the right side belong to the right little finger.
  return FINGER_OF_COLUMN[column] ?? 'rightLittle';
}

/** Which key to press for a letter. `key` is what the key writes without Shift. */
export interface KeyPress {
  readonly key: string;
  readonly finger: Finger;
  readonly shift: boolean;
  readonly altGr: boolean;
  /** An accent key that comes first. */
  readonly before?: KeyPress;
}

/** Finds a letter in lists like "ąa ćc". Gives the rest of its entry: "a". */
const lookUp = (list: string | undefined, letter: string): string | undefined =>
  list
    ?.split(' ')
    .find((entry) => entry.startsWith(letter))
    ?.slice(1);

/** How to type a letter on this keyboard, or undefined when it cannot be typed. */
export function pressFor(letter: string, layout: Layout): KeyPress | undefined {
  if (letter === '') return undefined;
  if (letter === ' ') return { key: ' ', finger: 'thumb', shift: false, altGr: false };
  const { rows, altGr, accents } = KEYBOARDS[layout];
  for (const [rowIndex, { base, shift }] of rows.entries()) {
    const isBase = base.includes(letter);
    const keyIndex = isBase ? base.indexOf(letter) : shift.indexOf(letter);
    if (keyIndex < 0) continue;
    const finger = fingerFor(rowIndex, keyIndex);
    return { key: base.charAt(keyIndex), finger, shift: !isBase, altGr: false };
  }
  const plain = pressFor(lookUp(altGr, letter) ?? '', layout);
  if (plain) return { ...plain, altGr: true };
  const [accent = '', withoutAccent = ''] = lookUp(accents, letter) ?? '';
  const second = pressFor(withoutAccent, layout);
  const before = pressFor(accent, layout);
  return second && before ? { ...second, before } : undefined;
}
