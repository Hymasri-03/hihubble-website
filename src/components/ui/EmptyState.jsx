import { Button } from './Button';

export function EmptyState({ icon, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-hubble-purpleBorder/80 bg-white px-6 py-11 text-center shadow-hubble dark:border-cosmic-border dark:bg-cosmic-surface/95 dark:shadow-cosmic">
      <div className="mb-3.5 flex h-[68px] w-[68px] items-center justify-center rounded-full border-[1.5px] border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary shadow-hubble-sm dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent">
        {icon}
      </div>
      <h3 className="font-display text-[17px] font-bold text-hubble-textPrimary dark:text-white">
        {title}
      </h3>
      <p className="mt-1.5 max-w-[280px] text-[13px] leading-[19px] text-hubble-textMuted dark:text-cosmic-muted">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button className="mt-5 px-6" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
