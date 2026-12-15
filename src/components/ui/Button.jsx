import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

const variantClasses = {
  primary:
    'bg-hubble-gradient text-white shadow-hubble-sm hover:brightness-105 active:scale-[0.99]',
  secondary:
    'bg-hubble-purpleSoft text-hubble-textPrimary hover:bg-hubble-purpleBorder/70 dark:bg-cosmic-elevated dark:text-cosmic-accent dark:hover:bg-cosmic-border',
  outline:
    'border border-hubble-purpleBorder bg-white/80 text-hubble-textPrimary hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated',
  ghost:
    'text-hubble-textBody hover:bg-hubble-purpleSoft/70 hover:text-hubble-textPrimary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-white',
  danger: 'bg-hubble-error text-white hover:brightness-105',
};

const sizeClasses = {
  sm: 'h-8 px-3 text-xs rounded-full gap-1.5',
  md: 'h-10 px-4 text-sm rounded-full gap-2',
  lg: 'h-12 px-6 text-base rounded-2xl gap-2',
  icon: 'h-10 w-10 rounded-full p-0',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'focus-ring inline-flex items-center justify-center font-semibold transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-55',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
}
