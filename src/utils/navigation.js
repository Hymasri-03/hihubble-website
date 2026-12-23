let lastBackNavAt = 0;

/**
 * Returns true when React Router has at least one in-app history entry to step back to.
 */
export function canGoBack() {
  if (typeof window === 'undefined') return false;
  const idx = window.history?.state?.idx;
  if (typeof idx === 'number') {
    return idx > 0;
  }
  return window.history.length > 1;
}

/**
 * Navigates exactly one step backward in the app's history stack.
 * Falls back to `fallbackPath` (default '/') when no prior in-app history exists.
 * Includes a short debounce guard to prevent accidental double-back navigation.
 */
export function goBack(navigate, fallbackPath = '/') {
  if (typeof navigate !== 'function') return;
  const now = Date.now();
  if (now - lastBackNavAt < 220) return;
  lastBackNavAt = now;

  if (canGoBack()) {
    navigate(-1);
  } else {
    navigate(fallbackPath, { replace: true });
  }
}

export function readSessionState(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeSessionState(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private mode errors
  }
}
