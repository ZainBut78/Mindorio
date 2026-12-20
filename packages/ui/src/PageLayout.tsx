import type { ReactNode } from 'react';
import { AdSlot } from './AdSlot';

/** Content column + optional 300px right rail; on mobile the rail is hidden and a 320×50 ad closes the page. */
export function PageLayout({
  children,
  rail,
  adLabel,
}: {
  children: ReactNode;
  rail?: ReactNode;
  adLabel: string;
}) {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-8">
      <div className="flex gap-6">
        <main id="main" tabIndex={-1} className="flex min-w-0 flex-1 flex-col gap-5 outline-none">
          {children}
        </main>
        {rail}
      </div>
      <div className="mt-8 flex justify-center lg:hidden">
        <AdSlot variant="mobile" label={adLabel} />
      </div>
    </div>
  );
}
