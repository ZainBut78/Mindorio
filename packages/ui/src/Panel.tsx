import type { ReactNode } from 'react';
import { cn } from './cn';

export interface PanelProps {
  children: ReactNode;
  /** Element to render. Use "a" together with `href` for clickable cards. */
  as?: 'div' | 'section' | 'aside' | 'article' | 'a';
  href?: string;
  /** Gold border for featured panels. */
  highlight?: boolean;
  className?: string;
}

export function Panel({ children, as = 'div', href, highlight = false, className }: PanelProps) {
  const classes = cn(
    'rounded-xl border bg-surface',
    highlight ? 'border-gold' : 'border-border',
    as === 'a' && 'no-underline text-text transition-colors hover:border-gold',
    className,
  );
  if (as === 'a') {
    return (
      <a href={href} className={classes}>
        {children}
      </a>
    );
  }
  const Tag = as;
  return <Tag className={classes}>{children}</Tag>;
}
