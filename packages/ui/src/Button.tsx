import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export type ButtonVariant = 'default' | 'gold';

const base =
  'inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-md border px-[1.125rem] ' +
  'text-sm font-semibold tracking-[0.04em] no-underline transition-colors box-border ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<ButtonVariant, string> = {
  default: 'border-border-strong bg-surface text-text hover:border-gold hover:text-gold-light',
  gold: 'border-gold bg-gold text-surface hover:border-gold-light hover:bg-gold-light',
};

export function buttonClass(variant: ButtonVariant = 'default', className?: string): string {
  return cn(base, variants[variant], className);
}

type CommonProps = { variant?: ButtonVariant; children: ReactNode; className?: string };

export type ButtonProps = CommonProps &
  (
    | ({ href?: undefined } & Omit<
        ButtonHTMLAttributes<HTMLButtonElement>,
        'className' | 'children'
      >)
    | ({ href: string } & Omit<
        AnchorHTMLAttributes<HTMLAnchorElement>,
        'className' | 'children' | 'href'
      >)
  );

/** Dark button with a gold-brown border; `variant="gold"` is the solid primary. Renders <a> when `href` is set. */
export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant, className, children, href, ...rest } = props;
    return (
      <a href={href} className={buttonClass(variant, className)} {...rest}>
        {children}
      </a>
    );
  }
  const { variant, className, children, type, ...rest } = props;
  return (
    <button type={type ?? 'button'} className={buttonClass(variant, className)} {...rest}>
      {children}
    </button>
  );
}
