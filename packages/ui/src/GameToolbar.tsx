import type { ReactNode } from 'react';
import { Panel } from './Panel';

/** Bar above the board: game buttons on the left, stats / pickers on the right. */
export function GameToolbar({ children, label }: { children: ReactNode; label: string }) {
  return (
    <Panel as="section" className="flex flex-wrap items-center gap-x-2 gap-y-1 p-2 sm:p-3">
      <h2 className="sr-only">{label}</h2>
      {children}
    </Panel>
  );
}
