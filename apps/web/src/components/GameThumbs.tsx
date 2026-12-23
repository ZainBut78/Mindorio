import { PlayingCard } from './PlayingCard';

const frame =
  'flex h-[7.5rem] items-center justify-center gap-1.5 bg-felt-red shadow-[inset_0_0_40px_rgba(0,0,0,0.5)]';

export function KlondikeThumb() {
  return (
    <div className={frame} aria-hidden="true">
      <PlayingCard rank="K" suit="S" />
      <PlayingCard rank="Q" suit="H" />
      <PlayingCard rank="J" suit="C" />
    </div>
  );
}

export function SpiderThumb() {
  return (
    <div className={frame} aria-hidden="true">
      <PlayingCard rank="A" suit="S" />
      <PlayingCard rank="2" suit="S" />
      <PlayingCard rank="3" suit="S" />
    </div>
  );
}

const SUDOKU = ['5', '', '3', '', '7', '', '9', '', '1'];

export function SudokuThumb() {
  return (
    <div className={frame} aria-hidden="true">
      <div className="grid grid-cols-[repeat(3,1.625rem)] gap-0.5 rounded bg-wood p-1">
        {SUDOKU.map((n, i) => (
          <div
            key={i}
            className="flex h-[1.625rem] items-center justify-center bg-card text-sm font-bold text-[#1b1712]"
          >
            {n}
          </div>
        ))}
      </div>
    </div>
  );
}

const WORDS = 'QWERMINDOZXCVBRTYUPL'.split('');
const FOUND = new Set([5, 6, 7, 8]);

export function WordSearchThumb() {
  return (
    <div className={frame} aria-hidden="true">
      <div className="grid grid-cols-[repeat(5,1.125rem)] gap-0.5 rounded bg-card p-1.5">
        {WORDS.map((ch, i) => (
          <div
            key={i}
            className={`flex h-[1.125rem] items-center justify-center text-xs font-bold ${
              FOUND.has(i) ? 'bg-[#ead7a4] text-[#8a5d0b]' : 'text-surface'
            }`}
          >
            {ch}
          </div>
        ))}
      </div>
    </div>
  );
}

const KEYS = ['QWERT', 'ASDFG', 'ZXCVB'];

export function TypingThumb() {
  return (
    <div className={frame} aria-hidden="true">
      <div className="flex flex-col gap-1 rounded bg-wood p-1.5">
        {KEYS.map((row) => (
          <div key={row} className="flex gap-1">
            {row.split('').map((key) => (
              <span
                key={key}
                className={`flex h-5 w-5 items-center justify-center rounded-sm text-xs font-bold text-[#1b1712] ${
                  key === 'F' ? 'bg-gold' : 'bg-card'
                }`}
              >
                {key}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
