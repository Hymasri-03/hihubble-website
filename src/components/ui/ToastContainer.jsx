import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/utils/cn';

const variantConfig = {
  info: {
    icon: Info,
    iconColor: 'text-hubble-primary dark:text-cosmic-accent',
    styles:
      'border-hubble-purpleBorder bg-white text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white',
  },
  success: {
    icon: CheckCircle2,
    iconColor: 'text-[#15803D] dark:text-emerald-300',
    styles:
      'border-emerald-300 bg-[#DCFCE7] text-[#15803D] dark:border-emerald-700 dark:bg-emerald-950/95 dark:text-emerald-100',
  },
  error: {
    icon: AlertCircle,
    iconColor: 'text-[#EF4444] dark:text-red-300',
    styles:
      'border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] dark:border-red-700 dark:bg-red-950/95 dark:text-red-100',
  },
  warning: {
    icon: AlertTriangle,
    iconColor: 'text-amber-600 dark:text-amber-300',
    styles:
      'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/95 dark:text-amber-100',
  },
};

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismissToast = useToastStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed left-1/2 top-16 z-[70] flex w-[calc(100%-1.5rem)] max-w-sm -translate-x-1/2 flex-col gap-2 md:left-auto md:right-5 md:top-5 md:translate-x-0"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const config = variantConfig[toast.variant] || variantConfig.info;
          const Icon = config.icon;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-hubble backdrop-blur-md',
                config.styles
              )}
              role={toast.variant === 'error' ? 'alert' : 'status'}
            >
              <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', config.iconColor)} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs opacity-90">{toast.description}</p>
                )}
                {toast.actionLabel && toast.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.onAction();
                      dismissToast(toast.id);
                    }}
                    className="focus-ring mt-1.5 inline-flex rounded-md text-xs font-bold underline underline-offset-2 hover:opacity-80"
                  >
                    {toast.actionLabel}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="focus-ring rounded-full p-1 opacity-75 transition-opacity hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
