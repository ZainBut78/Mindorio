import type { ReactNode } from 'react';
import { AdSlot } from './AdSlot';

/** Content column + optional 300px right rail; on mobile the rail is hidden, and with ads on a 320×50 ad closes the page. */
export function PageLayout({
  children,
  rail,
  adLabel,
}: {
  children: ReactNode;
  rail?: ReactNode;
  /** The word for an ad box. Without it there are no ads on the page. */
  adLabel?: string | undefined;
}) {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pb-6 pt-1 sm:px-8 sm:pt-6">
      <div className="flex gap-6">
        <main
          id="main"
          tabIndex={-1}
          className="flex min-w-0 flex-1 flex-col gap-3 outline-none sm:gap-5"
        >
          {children}
        </main>
        {rail}
      </div>
      {adLabel ? (
        <div className="mt-8 flex justify-center lg:hidden">
          <AdSlot variant="mobile" label={adLabel} />
        </div>
      ) : null}
    </div>
  );
}
