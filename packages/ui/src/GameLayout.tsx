import type { ReactNode } from 'react';
import { PageLayout } from './PageLayout';

/**
 * Game page frame: intro (breadcrumbs/H1/lead) → `game` (toolbar + board, normally ONE client island)
 * → static SEO content, next to the shared right rail. Everything except `game` stays server-rendered.
 */
export function GameLayout({
  intro,
  game,
  rail,
  adLabel,
  children,
}: {
  intro?: ReactNode;
  /** The game island: renders <GameToolbar> + <GameBoard>. */
  game: ReactNode;
  rail: ReactNode;
  adLabel?: string | undefined;
  /** Static page content that follows the game (how to play, FAQ …). */
  children?: ReactNode;
}) {
  return (
    <PageLayout rail={rail} adLabel={adLabel}>
      {intro}
      {game}
      {children}
    </PageLayout>
  );
}
