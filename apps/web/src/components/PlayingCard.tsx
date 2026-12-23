import type { Suit } from '@mindorio/engine-solitaire';
import { isRedSuit, SUIT_SIGN } from '@/lib/suits';

/** Decorative playing card (46×64 at 100% text size). */
export function PlayingCard({ rank, suit }: { rank: string; suit: Suit }) {
  const glyph = SUIT_SIGN[suit];
  return (
    <div
      aria-hidden="true"
      className={`relative box-border h-16 w-[2.875rem] rounded-[5px] bg-card px-[5px] py-1 text-[0.8125rem] font-bold shadow-[0_2px_4px_rgba(0,0,0,0.5)] ${
        isRedSuit(suit) ? 'text-suit-red' : 'text-suit-black'
      }`}
    >
      {rank}
      {glyph}
      <span className="absolute bottom-[3px] right-[5px] text-xl">{glyph}</span>
    </div>
  );
}
