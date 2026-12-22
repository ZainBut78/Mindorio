import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export type ButtonVariant = 'default' | 'gold';
export type ButtonSize = 'default' | 'icon';

const base =
  'inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-md border ' +
  'text-sm font-semibold tracking-[0.04em] no-underline transition-colors box-border ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<ButtonVariant, string> = {
  default: 'border-border-strong bg-surface text-text hover:border-gold hover:text-gold-light',
  gold: 'border-gold bg-gold text-surface hover:border-gold-light hover:bg-gold-light',
};

// Padding lives here, not in `base`: a px-0 in className loses to the button's own padding.
const sizes: Record<ButtonSize, string> = {
  default: 'px-[1.125rem]',
  icon: 'min-w-[2.75rem] px-0',
};

export function buttonClass(
  variant: ButtonVariant = 'default',
  className?: string,
  size: ButtonSize = 'default',
): string {
  return cn(base, sizes[size], variants[variant], className);
}

type CommonProps = {
  variant?: ButtonVariant;
  /** "icon" is a 44px square with no padding, for a button that shows one icon or digit. */
  size?: ButtonSize;
  children: ReactNode;
  className?: string;
};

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
    const { variant, size, className, children, href, ...rest } = props;
    return (
      <a href={href} className={buttonClass(variant, className, size)} {...rest}>
        {children}
      </a>
    );
  }
  const { variant, size, className, children, type, ...rest } = props;
  return (
    <button type={type ?? 'button'} className={buttonClass(variant, className, size)} {...rest}>
      {children}
    </button>
  );
}
