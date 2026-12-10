import { useEffect, useState } from 'react';

const STORAGE_KEY = 'color-scheme';

function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredOverride() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function syncMeta(override) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = override ?? 'light dark';
  }
}

/**
 * Two-state theme toggle honoring system preference by default and persisting
 * overrides via <meta name="color-scheme"> and localStorage.
 */
export default function ThemeToggle() {
  const [override, setOverride] = useState(() => getStoredOverride());
  const [systemTheme, setSystemTheme] = useState(() => getSystemTheme());

  const effectiveTheme = override ?? systemTheme;
  const isDark = effectiveTheme === 'dark';

  useEffect(() => {
    syncMeta(override);
  }, [override]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => setSystemTheme(mq.matches ? 'dark' : 'light');
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        setOverride(getStoredOverride());
      }
    };

    mq.addEventListener('change', handleSystemChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      mq.removeEventListener('change', handleSystemChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  function handleToggle() {
    const target = isDark ? 'light' : 'dark';
    const nextOverride = target === systemTheme ? null : target;
    try {
      if (nextOverride) {
        localStorage.setItem(STORAGE_KEY, nextOverride);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Continue applying in-memory theme when storage is restricted.
    }
    setOverride(nextOverride);
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-canvas"
    >
      <span aria-hidden="true">{isDark ? '☀' : '☾'}</span>
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
