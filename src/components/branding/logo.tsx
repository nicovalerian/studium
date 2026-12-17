import { cn } from '@/lib/utils';

type LogoSize = 'sm' | 'md' | 'lg';
type LogoTheme = 'default' | 'inverse';

interface LogoProps {
  size?: LogoSize;
  theme?: LogoTheme;
  className?: string;
  showTagline?: boolean;
  tagline?: string;
}

const sizeStyles = {
  sm: {
    wrapper: 'gap-2.5',
    mark: 'h-10 w-10',
    dot: 'left-2.5 right-2.5 top-[11px] h-1',
    lineOne: 'left-2.5 right-2.5 top-[18px] h-1',
    lineTwo: 'left-2.5 right-4 top-[25px] h-1',
    title: 'text-lg',
    subtitle: 'text-[11px]',
  },
  md: {
    wrapper: 'gap-3',
    mark: 'h-12 w-12',
    dot: 'left-3 right-3 top-[13px] h-[5px]',
    lineOne: 'left-3 right-3 top-[22px] h-[5px]',
    lineTwo: 'left-3 right-5 top-[31px] h-[5px]',
    title: 'text-xl',
    subtitle: 'text-[11px]',
  },
  lg: {
    wrapper: 'gap-4',
    mark: 'h-14 w-14',
    dot: 'left-3.5 right-3.5 top-[15px] h-1.5',
    lineOne: 'left-3.5 right-3.5 top-[25px] h-1.5',
    lineTwo: 'left-3.5 right-6 top-[35px] h-1.5',
    title: 'text-2xl',
    subtitle: 'text-xs',
  },
} satisfies Record<
  LogoSize,
  {
    wrapper: string;
    mark: string;
    dot: string;
    lineOne: string;
    lineTwo: string;
    title: string;
    subtitle: string;
  }
>;

const themeStyles = {
  default: {
    title: 'text-warm-900',
    subtitle: 'text-warm-500',
    ring: 'ring-warm-900/5',
  },
  inverse: {
    title: 'text-white',
    subtitle: 'text-white/75',
    ring: 'ring-white/10',
  },
} satisfies Record<LogoTheme, { title: string; subtitle: string; ring: string }>;

export function Logo({
  size = 'md',
  theme = 'default',
  className,
  showTagline = false,
  tagline = 'Study from source',
}: LogoProps) {
  const sizeStyle = sizeStyles[size];
  const themeStyle = themeStyles[theme];

  return (
    <div className={cn('inline-flex items-center', sizeStyle.wrapper, className)}>
      <span
        className={cn(
          'relative isolate flex shrink-0 overflow-hidden bg-warm-900 ring-1',
          sizeStyle.mark,
          themeStyle.ring
        )}
        aria-hidden="true"
      >
        {/* A ruled sheet: the cited line in magenta, the rest in paper. */}
        <span className={cn('absolute bg-primary', sizeStyle.dot)} />
        <span className={cn('absolute bg-white', sizeStyle.lineOne)} />
        <span className={cn('absolute bg-white/60', sizeStyle.lineTwo)} />
      </span>

      <span className="flex flex-col">
        <span
          className={cn(
            'font-display font-semibold leading-none tracking-[-0.02em]',
            sizeStyle.title,
            themeStyle.title
          )}
        >
          Studium
        </span>
        {showTagline ? (
          <span
            className={cn(
              'mt-1 font-serif',
              sizeStyle.subtitle,
              themeStyle.subtitle
            )}
          >
            {tagline}
          </span>
        ) : null}
      </span>
    </div>
  );
}
