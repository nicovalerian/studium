import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md';
  className?: string;
}

const SIZES = {
  sm: { mark: 'h-7 w-7', name: 'text-[25px]', gap: 'gap-2' },
  md: { mark: 'h-9 w-9', name: 'text-[33px]', gap: 'gap-2.5' },
};

/** A ruled sheet with the cited line highlighted. The name's capital is about as tall as the mark's lines. */
export function Logo({ size = 'sm', className }: LogoProps) {
  const { mark, name, gap } = SIZES[size];
  return (
    <span className={cn('inline-flex items-center text-warm-900', gap, className)}>
      <svg viewBox="0 0 28 28" className={cn('shrink-0', mark)} aria-hidden="true">
        <rect width="28" height="28" rx="3" fill="currentColor" />
        <rect x="6" y="7" width="16" height="3.5" fill="hsl(var(--marker-yellow))" />
        <rect x="6" y="12.5" width="16" height="3.5" fill="#fff" />
        <rect x="6" y="18" width="11" height="3.5" fill="#fff" fillOpacity="0.6" />
      </svg>
      <span className={cn('font-display font-bold leading-none tracking-[-0.035em]', name)}>Studium</span>
    </span>
  );
}
