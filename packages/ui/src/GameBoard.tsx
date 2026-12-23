import type { ReactNode } from 'react';
import { cn } from './cn';

/**
 * The "Luxury Card Room" table: dark wood rail (#2a160c) with a thin gold line, rounded casino-table
 * shape, felt with an inner vignette. Felt colour = `--felt`, switched via html[data-board-theme]
 * (red #7a1420 default · green #1d5a3e · navy #14284f), see globals.css.
 */
export function GameBoard({
  children,
  label,
  className,
}: {
  children: ReactNode;
  /** Accessible name of the play area. */
  label: string;
  /** Classes for the felt surface (layout of the game itself). */
  className?: string;
}) {
  return (
    <section
      aria-label={label}
      data-game-board
      className="rounded-[1.5rem] bg-wood p-2 shadow-[0_14px_36px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(230,199,122,0.25),inset_0_-2px_6px_rgba(0,0,0,0.5)] sm:rounded-[3rem] sm:p-4"
    >
      <div className="rounded-[1.1rem] border border-gold p-px sm:rounded-[2.3rem]">
        <div
          data-felt
          className={cn(
            'relative min-h-[min(22rem,40svh)] overflow-hidden rounded-[1.05rem] bg-[var(--felt)] sm:rounded-[2.25rem]',
            'shadow-[inset_0_0_70px_rgba(0,0,0,0.55),inset_0_0_8px_rgba(0,0,0,0.7)]',
            className,
          )}
        >
          {/* felt lighting + vignette (decorative) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,rgba(255,255,255,0.09),transparent_55%),radial-gradient(ellipse_at_50%_50%,transparent_45%,rgba(0,0,0,0.5)_100%)]"
          />
          <div className="relative z-10 flex min-h-[inherit] flex-col">{children}</div>
        </div>
      </div>
    </section>
  );
}
