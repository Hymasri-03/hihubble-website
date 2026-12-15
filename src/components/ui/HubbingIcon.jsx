export function HubbingIcon({ className = 'h-5 w-5', color = 'currentColor' }) {
  const infinityPath =
    'M18 10 C14.6 4.0 10.6 2.5 7.4 2.5 C3.8 2.5 2.0 5.6 2.0 10 C2.0 14.4 3.8 17.5 7.4 17.5 C10.6 17.5 14.6 16.0 18 10 C21.4 4.0 25.4 2.5 28.6 2.5 C32.2 2.5 34.0 5.6 34.0 10 C34.0 14.4 32.2 17.5 28.6 17.5 C25.4 17.5 21.4 16.0 18 10 Z';

  return (
    <svg
      viewBox="0 0 36 20"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d={infinityPath}
        stroke={color}
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={infinityPath}
        stroke="#E44C8C"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={infinityPath}
        stroke={color}
        strokeWidth="3.2"
        strokeDasharray="1.1 2.0"
        strokeLinecap="butt"
      />
      <path
        d={infinityPath}
        stroke="#E44C8C"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
