import { useState } from 'react';
import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/format';

const sizeMap = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export function Avatar({ src, name, size = 'md', ring = false, className }) {
  const [imgError, setImgError] = useState(false);

  const inner =
    src && !imgError ? (
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setImgError(true)}
        className="h-full w-full rounded-full object-cover"
      />
    ) : (
      <span className="flex h-full w-full items-center justify-center rounded-full bg-hubble-gradient font-bold text-white">
        {getInitials(name)}
      </span>
    );

  if (ring) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center rounded-full bg-hubble-brand-gradient p-[2px]',
          sizeMap[size],
          className
        )}
      >
        <span className="flex h-full w-full items-center justify-center rounded-full bg-white p-[1.5px] dark:bg-cosmic-bg">
          {inner}
        </span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
        sizeMap[size],
        className
      )}
    >
      {inner}
    </span>
  );
}
