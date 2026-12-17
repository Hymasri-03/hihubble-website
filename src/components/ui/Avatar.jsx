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

const roundedSquareRadiusMap = {
  xs: { outer: 'rounded-lg', middle: 'rounded-[6px]', inner: 'rounded-[4.5px]' },
  sm: { outer: 'rounded-xl', middle: 'rounded-[10px]', inner: 'rounded-[8.5px]' },
  md: { outer: 'rounded-xl', middle: 'rounded-[10px]', inner: 'rounded-[8.5px]' },
  lg: { outer: 'rounded-2xl', middle: 'rounded-[14px]', inner: 'rounded-[12.5px]' },
  xl: { outer: 'rounded-2xl', middle: 'rounded-[14px]', inner: 'rounded-[12.5px]' },
};

export function Avatar({ src, name, size = 'md', ring = false, shape = 'circle', className }) {
  const [imgError, setImgError] = useState(false);

  const isRoundedSquare = shape === 'rounded-square';
  const sqRadius = roundedSquareRadiusMap[size] || roundedSquareRadiusMap.md;
  const outerRadius = isRoundedSquare ? sqRadius.outer : 'rounded-full';
  const middleRadius = isRoundedSquare ? sqRadius.middle : 'rounded-full';
  const innerRadius = isRoundedSquare ? (ring ? sqRadius.inner : sqRadius.outer) : 'rounded-full';

  const inner =
    src && !imgError ? (
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setImgError(true)}
        className={cn('h-full w-full object-cover', innerRadius)}
      />
    ) : (
      <span
        className={cn(
          'flex h-full w-full items-center justify-center bg-hubble-gradient font-bold text-white',
          innerRadius
        )}
      >
        {getInitials(name)}
      </span>
    );

  if (ring) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center bg-hubble-brand-gradient p-[2px]',
          outerRadius,
          sizeMap[size],
          className
        )}
      >
        <span
          className={cn(
            'flex h-full w-full items-center justify-center bg-white p-[1.5px] dark:bg-cosmic-bg',
            middleRadius
          )}
        >
          {inner}
        </span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden',
        outerRadius,
        sizeMap[size],
        className
      )}
    >
      {inner}
    </span>
  );
}
