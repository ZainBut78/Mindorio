import { cn } from './cn';

/**
 * Fixed-size advertisement placeholder. The box is always reserved at its final size, so an ad
 * loading later can never shift the layout. The AdSense script is NOT added yet.
 *  - rail   : 300×250 (desktop right rail)
 *  - mobile : 320×50 (bottom of the page on small screens)
 */
export type AdVariant = 'rail' | 'mobile';

const SIZES: Record<AdVariant, { width: number; height: number }> = {
  rail: { width: 300, height: 250 },
  mobile: { width: 320, height: 50 },
};

export function AdSlot({
  variant,
  label,
  className,
}: {
  variant: AdVariant;
  /** Localised word, e.g. "Advertisement". */
  label: string;
  className?: string;
}) {
  const { width, height } = SIZES[variant];
  return (
    <div
      data-ad-slot={variant}
      role="complementary"
      aria-label={label}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-xl border border-dashed border-border',
        'text-[0.8125rem] text-faint',
        className,
      )}
      style={{ width, height, minWidth: width, minHeight: height }}
    >
      {label} · {width}×{height}
    </div>
  );
}
