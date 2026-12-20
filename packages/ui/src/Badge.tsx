import type { ReactNode } from 'react';
import { cn } from './cn';

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-border-strong bg-wood px-2.5 py-0.5',
        'text-xs font-bold uppercase tracking-[0.12em] text-gold-light',
        className,
      )}
    >
      {children}
    </span>
  );
}
