import type { ReactNode } from 'react';
import { AdSlot } from './AdSlot';

/** 300px desktop rail: an ad (300×250) when ads are on, then panels. Hidden below the lg breakpoint. */
export function RightRail({
  adLabel,
  children,
}: {
  adLabel?: string | undefined;
  children?: ReactNode;
}) {
  return (
    <aside className="hidden w-[300px] shrink-0 flex-col gap-4 lg:flex">
      {adLabel ? <AdSlot variant="rail" label={adLabel} /> : null}
      {children}
    </aside>
  );
}
