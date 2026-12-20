import type { ReactNode } from 'react';
import { AdSlot } from './AdSlot';

/** 300px desktop rail: ad (300×250) first, then panels. Hidden below the lg breakpoint. */
export function RightRail({ adLabel, children }: { adLabel: string; children?: ReactNode }) {
  return (
    <aside className="hidden w-[300px] shrink-0 flex-col gap-4 lg:flex">
      <AdSlot variant="rail" label={adLabel} />
      {children}
    </aside>
  );
}
