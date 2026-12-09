import { cn } from '../../lib/utils';

interface EduPathLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  showTagline?: boolean;
  inverted?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'w-8 h-8', text: 'text-lg', tag: 'text-[9px]' },
  md: { box: 'w-10 h-10', text: 'text-xl', tag: 'text-[10px]' },
  lg: { box: 'w-12 h-12', text: 'text-2xl', tag: 'text-xs' },
};

export function EduPathLogo({
  size = 'md',
  showText = true,
  showTagline = false,
  inverted = false,
  className,
}: EduPathLogoProps) {
  const s = SIZE_MAP[size];

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          s.box,
          'rounded-xl overflow-hidden bg-white/95 dark:bg-slate-900/90 shadow-md shadow-blue-500/20 flex items-center justify-center shrink-0'
        )}
      >
        <img
          src="/logo.png"
          alt="EduPath logo"
          className="w-full h-full object-contain"
        />
      </div>

      {showText && (
        <div className="leading-tight">
          <span
            className={cn(
              s.text,
              'font-black tracking-tight block',
              inverted ? 'text-white' : 'text-slate-900 dark:text-white'
            )}
          >
            Edu<span className="bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500 bg-clip-text text-transparent">Path</span>
          </span>
          {showTagline && (
            <span
              className={cn(
                s.tag,
                'font-medium block truncate',
                inverted ? 'text-cyan-200' : 'text-slate-500 dark:text-slate-400'
              )}
            >
              Your Journey. Your Skills. Your Future.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
