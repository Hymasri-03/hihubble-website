import { useEffect } from 'react';
import { useAppStore } from '@/store';

export function ThemeSyncProvider({ children }) {
  const themeMode = useAppStore((s) => s.themeMode);
  const settings = useAppStore((s) => s.settings);
  const highContrast = Boolean(settings?.highContrast);
  const largerText = Boolean(settings?.largerText);
  const reduceMotion = Boolean(settings?.reduceMotion);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', themeMode === 'dark');
    root.classList.toggle('a11y-high-contrast', highContrast);
    root.classList.toggle('a11y-large-text', largerText);
    root.classList.toggle('a11y-reduce-motion', reduceMotion);
  }, [themeMode, highContrast, largerText, reduceMotion]);

  return <>{children}</>;
}
