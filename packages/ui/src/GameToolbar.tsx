import type { ReactNode } from 'react';
import { Panel } from './Panel';

/** Bar with the game buttons on the left and the table colour picker on the right. */
export function GameToolbar({ children, label }: { children: ReactNode; label: string }) {
  return (
    <Panel as="section" className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 p-2">
      <h2 className="sr-only">{label}</h2>
      {children}
    </Panel>
  );
}
