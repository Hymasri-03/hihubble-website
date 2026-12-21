import { cn } from '@/utils/cn';

const badgeStyles = {
  purple:
    'bg-hubble-purpleSoft text-hubble-textPrimary border-hubble-purpleBorder dark:bg-cosmic-elevated dark:text-cosmic-accent dark:border-cosmic-border',
  pink: 'bg-hubble-accentPink text-white border-transparent',
  success:
    'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  warning:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  neutral:
    'bg-gray-100 text-gray-700 border-gray-200 dark:bg-cosmic-surfaceAlt dark:text-cosmic-muted dark:border-cosmic-border',
  muted:
    'bg-gray-100 text-gray-600 border-gray-200 dark:bg-cosmic-surfaceAlt dark:text-cosmic-muted dark:border-cosmic-border',
};

export function Badge({ children, variant = 'purple', className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold leading-tight',
        badgeStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
