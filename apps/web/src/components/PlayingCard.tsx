type Suit = 'S' | 'H' | 'D' | 'C';

const GLYPH: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
const RED: Suit[] = ['H', 'D'];

/** Decorative playing card (46×64 at 100% text size). Text-presentation selector keeps suits monochrome. */
export function PlayingCard({ rank, suit }: { rank: string; suit: Suit }) {
  const glyph = `${GLYPH[suit]}\uFE0E`;
  return (
    <div
      aria-hidden="true"
      className={`relative box-border h-16 w-[2.875rem] rounded-[5px] bg-card px-[5px] py-1 text-[0.8125rem] font-bold shadow-[0_2px_4px_rgba(0,0,0,0.5)] ${
        RED.includes(suit) ? 'text-suit-red' : 'text-suit-black'
      }`}
    >
      {rank}
      {glyph}
      <span className="absolute bottom-[3px] right-[5px] text-xl">{glyph}</span>
    </div>
  );
}
