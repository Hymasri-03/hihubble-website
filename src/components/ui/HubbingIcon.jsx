import hubbingIconPng from '@/assets/hubbing-icon.png';

export function HubbingIcon({
  className = 'h-[21px] w-[21px]',
  color = 'currentColor',
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
      style={{
        backgroundColor: color,
        maskImage: `url(${hubbingIconPng})`,
        WebkitMaskImage: `url(${hubbingIconPng})`,
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
      }}
    />
  );
}
