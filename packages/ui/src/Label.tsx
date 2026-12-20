import type { ReactNode } from 'react';
import { cn } from './cn';

/** Uppercase, letter-spaced, gold 12px label. */
export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('text-xs font-bold uppercase tracking-[0.16em] text-gold', className)}>
      {children}
    </div>
  );
}
