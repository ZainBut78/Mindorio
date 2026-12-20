import type { ReactNode } from 'react';
import { PageLayout } from './PageLayout';
import { Panel } from './Panel';

/**
 * Game page frame: [toolbar] above [game area], with the shared right rail.
 * The game area is where an engine's client "island" mounts; everything else stays server-rendered.
 */
export function GameLayout({
  intro,
  toolbar,
  gameArea,
  rail,
  adLabel,
  gameAreaLabel,
  children,
}: {
  /** Breadcrumbs, H1 and lead text above the toolbar. */
  intro?: ReactNode;
  toolbar: ReactNode;
  gameArea: ReactNode;
  rail: ReactNode;
  adLabel: string;
  gameAreaLabel: string;
  /** Static page content that follows the game (how to play, FAQ …). */
  children?: ReactNode;
}) {
  return (
    <PageLayout rail={rail} adLabel={adLabel}>
      {intro}
      <Panel as="section" className="flex flex-wrap items-center gap-3 p-3">
        {toolbar}
      </Panel>
      <section
        aria-label={gameAreaLabel}
        className="flex min-h-[22rem] items-center justify-center rounded-xl border border-border bg-felt-green p-4 shadow-[inset_0_0_60px_rgba(0,0,0,0.5)]"
      >
        {gameArea}
      </section>
      {children}
    </PageLayout>
  );
}
