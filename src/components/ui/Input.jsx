import { forwardRef } from 'react';
import { cn } from '@/utils/cn';

export const Input = forwardRef(function Input(
  { label, error, helperText, leftIcon, rightSlot, className, id, ...rest },
  ref
) {
  const inputId = id ?? (label ? `field-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-xs font-semibold text-hubble-textPrimary dark:text-cosmic-accent"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 text-hubble-textMuted dark:text-cosmic-muted">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={cn(
            'focus-ring w-full rounded-xl border bg-hubble-inputBg px-3.5 py-2.5 text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder transition-colors dark:bg-cosmic-elevated dark:text-white dark:placeholder:text-cosmic-muted/70',
            error
              ? 'border-hubble-error focus-visible:ring-hubble-error'
              : 'border-hubble-purpleBorder dark:border-cosmic-border',
            leftIcon ? 'pl-10' : '',
            rightSlot ? 'pr-10' : '',
            className
          )}
          {...rest}
        />
        {rightSlot && <div className="absolute right-2.5 flex items-center">{rightSlot}</div>}
      </div>
      {error && (
        <p
          id={inputId ? `${inputId}-error` : undefined}
          className="mt-1 text-xs font-medium text-hubble-error"
          role="alert"
        >
          {error}
        </p>
      )}
      {!error && helperText && (
        <p className="mt-1 text-xs text-hubble-textMuted dark:text-cosmic-muted">{helperText}</p>
      )}
    </div>
  );
});
