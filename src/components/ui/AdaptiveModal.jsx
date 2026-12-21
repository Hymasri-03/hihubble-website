import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

export function AdaptiveModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'md:max-w-lg',
  staticMode = false,
  zIndexClass = 'z-50',
}) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open]);

  useEffect(() => {
    if (!open || !staticMode) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open, staticMode]);

  if (staticMode) {
    if (!open) return null;
    return (
      <div
        className={cn(
          'fixed inset-0 flex items-end justify-center md:items-center md:p-4',
          zIndexClass
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div
          onClick={onClose}
          className="fixed inset-0 bg-[#140C2C]/75"
        />
        <div
          className={cn(
            'relative z-10 max-h-[88vh] w-full overflow-hidden rounded-t-3xl border border-hubble-purpleBorder bg-white shadow-hubble dark:border-cosmic-border dark:bg-cosmic-surface dark:shadow-cosmic md:rounded-3xl',
            maxWidthClass
          )}
        >
          <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
            <div className="h-1.5 w-10 rounded-full bg-hubble-purpleBorder dark:bg-cosmic-border" />
          </div>

          <div className="flex items-center justify-between border-b border-hubble-purpleBorder/80 px-5 py-3.5 dark:border-cosmic-border">
            <div>
              <h2 className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-hubble-purpleBg text-hubble-textPrimary hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[72vh] overflow-y-auto overscroll-contain p-5">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className={cn(
            'fixed inset-0 flex items-end justify-center md:items-center md:p-4',
            zIndexClass
          )}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-cosmic-bg/55 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className={cn(
              'relative z-10 max-h-[88vh] w-full overflow-hidden rounded-t-3xl border border-hubble-purpleBorder bg-white shadow-hubble dark:border-cosmic-border dark:bg-cosmic-surface dark:shadow-cosmic md:rounded-3xl',
              maxWidthClass
            )}
          >
            <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
              <div className="h-1.5 w-10 rounded-full bg-hubble-purpleBorder dark:bg-cosmic-border" />
            </div>

            <div className="flex items-center justify-between border-b border-hubble-purpleBorder/80 px-5 py-3.5 dark:border-cosmic-border">
              <div>
                <h2 className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-hubble-purpleBg text-hubble-textPrimary hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[72vh] overflow-y-auto p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
