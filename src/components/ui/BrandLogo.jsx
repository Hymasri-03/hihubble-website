import mascotImg from '@/assets/mascot.png';
import { cn } from '@/utils/cn';

export function BrandLogo({ compact = false, className }) {
  return (
    <div className={cn('inline-flex items-center gap-[6px] select-none', className)}>
      <img
        src={mascotImg}
        alt="HiHubble mascot"
        className={cn(
          'shrink-0 object-contain',
          compact ? 'h-9 w-8' : 'h-[36px] w-[32px]'
        )}
        loading="eager"
      />
      {!compact && (
        <span className="inline-flex items-center font-display text-[22px] font-bold leading-[27px]">
          <span className="tracking-[-0.2px] text-[#6535EA] dark:text-[#9D6BFF]">H</span>
          <span className="relative mr-[1px] inline-flex items-center justify-center">
            <span className="tracking-[-0.2px] text-[#6535EA] dark:text-[#9D6BFF]">ı</span>
            <svg
              viewBox="0 0 32 29"
              className="pointer-events-none absolute left-1/2 top-[1px] h-[8px] w-[9px] -translate-x-1/2"
              aria-hidden="true"
            >
              <path
                fill="#FF3B8A"
                d="M16 28.2C7.4 22.4 1.2 16.7 1.2 9.6 1.2 4.9 4.8 1.2 9.2 1.2c2.8 0 5.2 1.5 6.8 3.8 1.6-2.3 4-3.8 6.8-3.8 4.4 0 8 3.7 8 8.4 0 7.1-6.2 12.8-14.8 18.6z"
              />
            </svg>
          </span>
          <span className="tracking-[-0.3px] text-[#211054] dark:text-[#EDE7FF]">Hubble</span>
        </span>
      )}
    </div>
  );
}
